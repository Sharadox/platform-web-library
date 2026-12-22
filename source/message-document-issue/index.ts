import { issueDraftInvoice } from "@sharadox/invoice-web-library/invoice-issue";
import { isInvoiceRefusal } from "@sharadox/invoice-web-library/invoice-refusal";
import type { Kysely } from "kysely";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The invoices linked to a message's subject that its email attaches. */
async function readDocumentLinks(
  { database }: PlatformServer,
  { identifier, subjectId }: Pick<PlatformMessage, "identifier" | "subjectId">,
): Promise<string[]> {
  if (identifier === "payment-received") {
    const rows = await database
      .selectFrom("payment_invoice")
      .select("invoice_id")
      .where("payment_id", "=", subjectId)
      .execute();
    return rows.map((row) => row.invoice_id);
  }
  if (identifier === "refund-sent") {
    const rows = await database
      .selectFrom("refund_invoice")
      .select("invoice_id")
      .where("refund_id", "=", subjectId)
      .execute();
    return rows.map((row) => row.invoice_id);
  }
  return [];
}

/**
 * Issues at their provider the draft invoices a message's email attaches (`payment-received`: its payment's
 * invoice-receipts, `payment_invoice`; `refund-sent`: its refund's credit note, `refund_invoice`), on the server's
 * database, outside any transaction, as the provider needs: right after the change, instead of waiting for the hourly
 * `retryDraftInvoices`. A provider's failure is the invoice library's to record and tell (`invoice-failed`, through the
 * outbox); the email waits for the document (`MessageWait`). Other messages, and a provider that can't issue
 * (records-only: Finance records the document made elsewhere), issue nothing. Answers how many it issued.
 *
 * @example
 * await issueMessageDocuments(server, { identifier: "payment-received", subjectId: paymentId });
 */
export async function issueMessageDocuments(
  server: PlatformServer,
  { identifier, subjectId }: Pick<PlatformMessage, "identifier" | "subjectId">,
): Promise<number> {
  const { database } = server;
  // A provider that can't issue (records-only) leaves the drafts for Finance to record: nothing to try.
  if (!server.invoicingProvider.capabilities.includes("issue")) return 0;
  const links = await readDocumentLinks(server, { identifier, subjectId });
  if (links.length === 0) return 0;
  const drafts = await database
    .selectFrom("invoice_draft")
    .select("invoice_id")
    .where("invoice_id", "in", links)
    .orderBy("invoice_id")
    .execute();
  if (drafts.length === 0) return 0;
  const { options } = createPlatformFlow(server, { send: createPlatformMessageSend() });
  let issued = 0;
  for (const { invoice_id: invoiceId } of drafts) {
    try {
      const invoice = await issueDraftInvoice(
        database as unknown as Kysely<InvoiceDatabase>,
        invoiceId,
        options.invoice,
      );
      if (invoice.state !== "draft") issued++;
    } catch (error) {
      // Canceled, or another provider's to issue: the email goes without it.
      if (!isInvoiceRefusal(error)) throw error;
    }
  }
  return issued;
}
