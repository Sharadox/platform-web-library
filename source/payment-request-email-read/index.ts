import { writeDocumentFileName } from "@sharadox/platform-web-library/document-number-write";
import { readPaymentRequest } from "@sharadox/payment-web-library/payment-request-read";
import { readDocumentFile } from "@sharadox/platform-web-library/document-file-read";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { renderPaymentRequestPdf } from "@sharadox/platform-web-library/payment-request-pdf-render";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * A payment request's email (`payment-requested`, `payment-reminder`; `subjectId` the request) to its payer, in the
 * payer's language: its number, what is owed and its due date, leading to the payment page with a `?link=`.
 * `payment-requested` attaches the request's PDF: the one kept with it, or, the first time, rendered now
 * (`renderPaymentRequestPdf`) and kept (`payment_request_file`), so the email and the proof match. The reminder can be
 * turned off. Null for an unknown request.
 *
 * @example
 * const email = await readPaymentRequestEmail(server, transaction, { identifier: "payment-requested", audience: "client", subjectId, jobId });
 */
export const readPaymentRequestEmail: ClientEmailRead = async (server, database, message) => {
  const identifier = message.identifier as PlatformEmailIdentifier;
  const options = createPlatformOptions({ ...server, database });
  const request = await readPaymentRequest(database, { paymentRequestId: message.subjectId }, options.payment);
  if (!request) return null;
  const locale = await readPartyLanguage(server, request.payerPartyId, database);
  const format = createEmailFormat(locale, server.configuration.company.timeZone);
  const attachments = [];
  if (identifier === "payment-requested") {
    let fileId = request.fileId;
    if (!fileId) {
      const rendered = (await renderPaymentRequestPdf(server, request.id, database))!;
      ({ fileId } = await storeDocumentFile(server, database, { thing: "payment-request", ...rendered }));
      await database
        .insertInto("payment_request_file")
        .values({ payment_request_id: request.id, file_id: fileId })
        .execute();
    }
    const content = (await readDocumentFile(server, fileId, database))!;
    const filename = writeDocumentFileName(
      "payment-request",
      request.number,
      locale,
      server.configuration.quotation.numbering.style,
    );
    attachments.push({ filename, contentType: "application/pdf", content });
  }
  return {
    identifier,
    partyId: request.payerPartyId,
    locale,
    values: { number: request.number, amount: format.money(request.owed), date: format.day(request.dueDate) },
    page: { path: `payment-request/${request.id}`, link: { type: "payment-request", subjectId: request.id } },
    attachments,
    optional: identifier === "payment-reminder",
  };
};
