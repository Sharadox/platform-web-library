import type { Kysely } from "kysely";
import { planInvoice } from "@sharadox/invoice-web-library/invoice-plan";
import { isInvoiceRefusal } from "@sharadox/invoice-web-library/invoice-refusal";
import { createMoney } from "@sharadox/money-web-library/money";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { shareInvoiceLines } from "@sharadox/platform-web-library/invoice-line-share";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Plans the credit note of a refund that succeeded, in the caller's transaction (issued after the commit, like every
 * document): it credits the refunded payment's invoice-receipt (`payment_invoice`, issued and not canceled) for the
 * refund's amount, the job's lines in proportion (`shareInvoiceLines`), with the refund's reason, and is linked to the
 * refund (`refund_invoice`) and the job (`job_invoice`). Nothing for a payment with no invoice-receipt issued yet (its
 * credit note is staff's to make), nor where the invoice library refuses it (already credited in full). Answers the
 * credit note's id, or null.
 *
 * @example
 * const creditNoteId = await planRefundCreditNote(transaction, { refundId }, flow);
 */
export async function planRefundCreditNote(
  database: Kysely<PlatformDatabase>,
  { refundId }: { refundId: string },
  { options }: Pick<PlatformFlow, "options">,
): Promise<string | null> {
  const source = await database
    .selectFrom("refund")
    .innerJoin("payment_invoice", "payment_invoice.payment_id", "refund.payment_id")
    .innerJoin("job_invoice", "job_invoice.invoice_id", "payment_invoice.invoice_id")
    .select(["refund.amount", "refund.reason_text", "payment_invoice.invoice_id", "job_invoice.job_id"])
    .where("refund.id", "=", refundId)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom("invoice_draft")
            .select("id")
            .whereRef("invoice_draft.invoice_id", "=", "payment_invoice.invoice_id"),
        ),
      ),
    )
    .orderBy("payment_invoice.created_at")
    .executeTakeFirst();
  if (!source) return null;
  const totals = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, source.job_id, options.work);
  const lines = shareInvoiceLines(totals, createMoney(Number(source.amount), options.payment.currency));
  try {
    const creditNoteId = await planInvoice(
      database as unknown as Kysely<InvoiceDatabase>,
      { kind: "credit-note", creditedInvoiceId: source.invoice_id, lines, reason: source.reason_text },
      options.invoice,
    );
    await database.insertInto("refund_invoice").values({ refund_id: refundId, invoice_id: creditNoteId }).execute();
    await database.insertInto("job_invoice").values({ job_id: source.job_id, invoice_id: creditNoteId }).execute();
    return creditNoteId;
  } catch (error) {
    if (isInvoiceRefusal(error)) return null;
    throw error;
  }
}
