import type { Kysely } from "kysely";
import { planInvoice } from "@sharadox/invoice-web-library/invoice-plan";
import { readPayment } from "@sharadox/payment-web-library/payment-read";
import { subtractMoney } from "@sharadox/money-web-library/money-subtract";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { shareInvoiceLines } from "@sharadox/platform-web-library/invoice-line-share";
import { readPaymentRequestJob } from "@sharadox/platform-web-library/payment-request-job-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Plans the invoice-receipts of a paid request's payments (the company's `invoicing.issueOn` is `payment`): one per
 * payment placed on it and not yet invoiced for the job, for what that payment placed there net of refunds, to the
 * request's payer, with the job's lines in proportion (`shareInvoiceLines`); each linked to the payment
 * (`payment_invoice`) and the job (`job_invoice`). Planned in the caller's transaction, never issued there: the
 * provider is called after the commit, by `retryDraftInvoices` (the hourly job) or the application right after it.
 * A request of no job plans nothing. Answers the invoices' ids.
 *
 * @example
 * const invoiceIds = await planPaymentInvoices(transaction, { paymentRequestId }, flow);
 */
export async function planPaymentInvoices(
  database: Kysely<PlatformDatabase>,
  { paymentRequestId }: { paymentRequestId: string },
  { options }: Pick<PlatformFlow, "options">,
): Promise<string[]> {
  const jobId = await readPaymentRequestJob(database, paymentRequestId);
  if (!jobId) return [];
  const { payer_party_id: customerPartyId } = await database
    .selectFrom("payment_request")
    .select("payer_party_id")
    .where("id", "=", paymentRequestId)
    .executeTakeFirstOrThrow();
  const allocations = await database
    .selectFrom("payment_allocation")
    .select("payment_id")
    .distinct()
    .where("payment_request_id", "=", paymentRequestId)
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("payment_invoice")
            .innerJoin("job_invoice", "job_invoice.invoice_id", "payment_invoice.invoice_id")
            .whereRef("payment_invoice.payment_id", "=", "payment_allocation.payment_id")
            .where("job_invoice.job_id", "=", jobId),
        ),
      ),
    )
    .orderBy("payment_id")
    .execute();
  if (allocations.length === 0) return [];
  const totals = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work);
  const invoiceIds: string[] = [];
  for (const { payment_id: paymentId } of allocations) {
    const payment = (await readPayment(
      database as unknown as Kysely<PaymentDatabase>,
      { paymentId },
      options.payment,
    ))!;
    const placed = payment.allocations.filter((allocation) => allocation.paymentRequestId === paymentRequestId);
    const amount = placed.reduce(
      (sum, allocation) => ({
        ...sum,
        amount: sum.amount + subtractMoney(allocation.amount, allocation.refunded).amount,
      }),
      { amount: 0, currency: payment.amount.currency },
    );
    const lines = shareInvoiceLines(totals, amount);
    if (lines.length === 0) continue;
    const invoiceId = await planInvoice(
      database as unknown as Kysely<InvoiceDatabase>,
      { kind: "invoice-receipt", customerPartyId, lines },
      options.invoice,
    );
    await database.insertInto("payment_invoice").values({ payment_id: paymentId, invoice_id: invoiceId }).execute();
    await database.insertInto("job_invoice").values({ job_id: jobId, invoice_id: invoiceId }).execute();
    invoiceIds.push(invoiceId);
  }
  return invoiceIds;
}
