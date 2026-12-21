import type { Kysely } from "kysely";
import { planInvoice } from "@sharadox/invoice-web-library/invoice-plan";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import { createMoney } from "@sharadox/money-web-library/money";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { shareInvoiceLines } from "@sharadox/platform-web-library/invoice-line-share";
import { readPaymentRequestJob } from "@sharadox/platform-web-library/payment-request-job-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Plans the invoice of a request just sent (the company's `invoicing.issueOn` is `request`): its amount, to its
 * payer, with the job's lines in proportion (`shareInvoiceLines`), linked to the job (`job_invoice`). Planned in the
 * caller's transaction and issued after the commit (`retryDraftInvoices`, or the application right after it). A
 * request of no job plans nothing. Answers the invoice's id, or null.
 *
 * @example
 * const invoiceId = await planRequestInvoice(transaction, { paymentRequestId }, flow);
 */
export async function planRequestInvoice(
  database: Kysely<PlatformDatabase>,
  { paymentRequestId }: { paymentRequestId: string },
  { options }: Pick<PlatformFlow, "options">,
): Promise<string | null> {
  const jobId = await readPaymentRequestJob(database, paymentRequestId);
  if (!jobId) return null;
  const request = await database
    .selectFrom("payment_request")
    .select(["payer_party_id", "amount"])
    .where("id", "=", paymentRequestId)
    .executeTakeFirstOrThrow();
  const totals = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work);
  const lines = shareInvoiceLines(totals, createMoney(Number(request.amount), options.payment.currency));
  const invoiceId = await planInvoice(
    database as unknown as Kysely<InvoiceDatabase>,
    { kind: "invoice", customerPartyId: request.payer_party_id, lines },
    options.invoice,
  );
  await database.insertInto("job_invoice").values({ job_id: jobId, invoice_id: invoiceId }).execute();
  return invoiceId;
}
