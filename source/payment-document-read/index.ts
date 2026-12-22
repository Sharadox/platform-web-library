import type { Kysely } from "kysely";
import { readInvoice } from "@sharadox/invoice-web-library/invoice-read";
import { readInvoicePdf } from "@sharadox/invoice-web-library/invoice-pdf-read";
import { isInvoiceRefusal } from "@sharadox/invoice-web-library/invoice-refusal";
import type { InvoiceFileDatabase } from "@sharadox/invoice-web-library/test-invoice-database/type";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import type { EmailAttachment } from "@sharadox/email-web-library/email-message/type";
import { readDocumentFile } from "@sharadox/platform-web-library/document-file-read";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { isLastAttempt, MessageWait } from "@sharadox/platform-web-library/message-wait";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The refusals of a document's PDF worth waiting out. */
const WAIT_REASONS = new Set(["pdf-pending", "provider-unavailable"]);

/**
 * The legal document a payment's email attaches, as its PDF (in `locale`'s words: `Fatura-Recibo FR 2027-14.pdf`):
 * `payment-received`'s invoice-receipt (`payment_invoice`), `refund-sent`'s credit note (`refund_invoice`). None when
 * there is none (an invoice per request, a payment of no job, a credit note staff make), it was canceled, or the
 * provider gives no PDF. While the document is still a draft, or the provider is still making its PDF or out for a
 * while, it waits
 * (`MessageWait`, tried again by the hourly run), and sends without on the message's last attempt.
 *
 * @example
 * const attachments = await readPaymentDocument(server, transaction, message, "pt");
 */
export async function readPaymentDocument(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  message: PlatformMessage,
  locale: string,
): Promise<EmailAttachment[]> {
  const refund = message.identifier === "refund-sent";
  const link = refund
    ? await database
        .selectFrom("refund_invoice")
        .select("invoice_id")
        .where("refund_id", "=", message.subjectId)
        .executeTakeFirst()
    : await database
        .selectFrom("payment_invoice")
        .select("invoice_id")
        .where("payment_id", "=", message.subjectId)
        .orderBy("created_at")
        .executeTakeFirst();
  if (!link) return [];
  const options = createPlatformOptions({ ...server, database }).invoice;
  const invoice = (await readInvoice(
    database as unknown as Kysely<InvoiceDatabase>,
    link.invoice_id,
    options.configuration.currency,
  ))!;
  if (invoice.state === "canceled") return [];
  const wait = (reason: string) => {
    if (isLastAttempt(message)) return [];
    throw new MessageWait(reason);
  };
  if (invoice.origin === "draft") return wait("invoice-draft");
  let fileId: string;
  try {
    ({ fileId } = await readInvoicePdf(database as unknown as Kysely<InvoiceFileDatabase>, invoice.id, options));
  } catch (error) {
    if (!isInvoiceRefusal(error)) throw error;
    // The provider still making it, or out for a while: wait. Anything else (no PDF from it) goes without.
    if (WAIT_REASONS.has(error.reason)) return wait(error.reason);
    return [];
  }
  const content = (await readDocumentFile(server, fileId, database))!;
  const words = readDocumentWords(locale);
  const name = `${refund ? words.creditNote : words.invoiceReceipt} ${invoice.number!.replaceAll("/", "-")}.pdf`;
  return [{ filename: name, contentType: "application/pdf", content }];
}
