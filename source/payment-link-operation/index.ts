import type { Kysely } from "kysely";
import { z } from "zod";
import { createPaymentOperations } from "@sharadox/payment-web-library/payment-operation";
import {
  DEFAULT_PAYMENT_METHOD_OFFERS,
  selectPaymentMethods,
} from "@sharadox/payment-web-library/payment-method-select";
import { PaymentRefusal } from "@sharadox/payment-web-library/payment-refusal";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";

type Database = Kysely<PlatformDatabase>;
const id = z.uuid();
const money = z.object({ amount: z.number().int(), currency: z.string() });

/** The online methods a checkout may offer. */
const ONLINE_METHODS = ["card", "mb-way", "multibanco", "bank-transfer"] as const;

/**
 * The platform's operations on payments the payment library can't answer alone: the methods offered for what a
 * request owes and its payer (`payment-method-read`, the company's `paymentMethods`), the links between payments and
 * the invoices made for them (`payment-invoice-list`, `payment_invoice`, by payment or by invoice) and the payments
 * no invoice covers yet (`payment-uninvoiced-list`, the latest received first, at most `limit`, 100 unless told).
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createPaymentLinkOperations(options);
 * const { methods } = await operations["payment-method-read"].run(database, { paymentRequestId });
 */
export function createPaymentLinkOperations(options: PlatformOptions) {
  const payment = createPaymentOperations(options.payment);
  const readRequest = payment["payment-request-read"].run as unknown as (
    database: Database,
    input: { paymentRequestId: string },
  ) => Promise<PaymentRequest>;
  const readPayment = payment["payment-read"].run as unknown as (
    database: Database,
    input: { paymentId: string },
  ) => Promise<unknown>;
  return {
    "payment-method-read": {
      name: "payment-method-read",
      way: "read" as const,
      description:
        "Reads the online payment methods a payment request's checkout offers now: for what it still owes and whether its payer is a consumer or a business, in the company's order (card, mb-way, multibanco, bank-transfer).",
      input: z.object({ paymentRequestId: id }),
      output: z.object({
        owed: money,
        payerKind: z.enum(["consumer", "business"]),
        methods: z.array(z.enum(ONLINE_METHODS)),
      }),
      run: async (database: Database, { paymentRequestId }: { paymentRequestId: string }) => {
        const request = await readRequest(database, { paymentRequestId });
        const { readPayer, methods } = options.payment;
        if (!readPayer) throw new PaymentRefusal("payer-missing");
        const { kind } = await readPayer(database as unknown as Kysely<PaymentDatabase>, request.payerPartyId);
        const offered = methods
          ? methods(request.owed, kind)
          : selectPaymentMethods(request.owed, kind, DEFAULT_PAYMENT_METHOD_OFFERS);
        return { owed: request.owed, payerKind: kind, methods: offered };
      },
    },
    "payment-invoice-list": {
      name: "payment-invoice-list",
      way: "read" as const,
      description:
        "Lists the links between payments and the invoicing documents made for them (invoice-receipts, receipts): a payment's (`paymentId`) or an invoice's (`invoiceId`), oldest first.",
      input: z
        .object({ paymentId: id.optional(), invoiceId: id.optional() })
        .refine((input) => input.paymentId !== undefined || input.invoiceId !== undefined, {
          message: "Give a paymentId or an invoiceId.",
        }),
      output: z.array(z.object({ paymentId: id, invoiceId: id })),
      run: async (database: Database, { paymentId, invoiceId }: { paymentId?: string; invoiceId?: string }) => {
        let query = database.selectFrom("payment_invoice").select(["payment_id", "invoice_id"]).orderBy("id");
        if (paymentId !== undefined) query = query.where("payment_id", "=", paymentId);
        if (invoiceId !== undefined) query = query.where("invoice_id", "=", invoiceId);
        const rows = await query.execute();
        return rows.map((row) => ({ paymentId: row.payment_id, invoiceId: row.invoice_id }));
      },
    },
    "payment-uninvoiced-list": {
      name: "payment-uninvoiced-list",
      way: "read" as const,
      description:
        "Lists the payments no invoicing document covers yet (money received with nothing issued for it: placed on no request, or its invoice not planned), the latest received first, at most `limit` (100 unless given).",
      input: z.object({ limit: z.number().int().min(1).max(100).optional() }),
      output: z.array(payment["payment-read"].output),
      run: async (database: Database, { limit = 100 }: { limit?: number }) => {
        const rows = await database
          .selectFrom("payment")
          .select("payment.id")
          .where((where) =>
            where.not(
              where.exists(
                where
                  .selectFrom("payment_invoice")
                  .select("id")
                  .whereRef("payment_invoice.payment_id", "=", "payment.id"),
              ),
            ),
          )
          .orderBy("payment.received_at", "desc")
          .orderBy("payment.id", "desc")
          .limit(limit)
          .execute();
        return Promise.all(rows.map((row) => readPayment(database, { paymentId: row.id })));
      },
    },
  };
}
