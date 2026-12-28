import { writeDocumentFileName } from "@sharadox/platform-web-library/document-number-write";
import { readQuotation } from "@sharadox/work-web-library/quotation-read";
import { PLATFORM_OPTIONAL_EMAILS } from "@sharadox/platform-web-library/email-words";
import { readDocumentFile } from "@sharadox/platform-web-library/document-file-read";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { EmailAttachment } from "@sharadox/email-web-library/email-message/type";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * A quotation's email (`quotation-sent`, `-follow-up`, `-expiring`, `-expired`, `-accepted`; `subjectId` the quotation)
 * to its client, in the language of the terms it carries (else the client's): its number, total and last valid day,
 * leading to the quotation's page with a `?link=` (the client's work once accepted). `quotation-sent` attaches its PDF;
 * `quotation-accepted` its PDF and the terms' PDF, to keep. Null for an unknown quotation.
 *
 * @example
 * const email = await readQuotationEmail(server, transaction, { identifier: "quotation-sent", audience: "client", subjectId, jobId });
 */
export const readQuotationEmail: ClientEmailRead = async (server, database, message) => {
  const { configuration } = server;
  const identifier = message.identifier as PlatformEmailIdentifier;
  const quotation = await readQuotation(database, message.subjectId, { currency: configuration.company.currency });
  if (!quotation) return null;
  const locale =
    quotation.terms?.localeIdentifier ?? (await readPartyLanguage(server, quotation.clientPartyId, database));
  const words = readDocumentWords(locale);
  const format = createEmailFormat(locale, configuration.company.timeZone);
  const attach = async (fileId: string | undefined, filename: string): Promise<EmailAttachment[]> => {
    const content = fileId ? await readDocumentFile(server, fileId, database) : null;
    return content ? [{ filename, contentType: "application/pdf", content }] : [];
  };
  const documentName = writeDocumentFileName(
    "quotation",
    quotation.number,
    locale,
    configuration.quotation.numbering.style,
  );
  const accepted = identifier === "quotation-accepted";
  const attachments =
    identifier === "quotation-sent" || accepted
      ? [
          ...(await attach(quotation.file?.fileId, documentName)),
          ...(accepted
            ? await attach(quotation.terms?.fileId, `${words.terms} ${quotation.terms?.identifier}.pdf`)
            : []),
        ]
      : [];
  const { number: jobNumber } = await database
    .selectFrom("job")
    .select("number")
    .where("id", "=", quotation.jobId)
    .executeTakeFirstOrThrow();
  return {
    identifier,
    partyId: quotation.clientPartyId,
    locale,
    values: { number: quotation.number, amount: format.money(quotation.total), date: format.day(quotation.validUntil) },
    page: accepted
      ? { path: `work/${jobNumber}` }
      : { path: `quotation/${quotation.id}`, link: { type: "quotation", subjectId: quotation.id } },
    attachments,
    optional: PLATFORM_OPTIONAL_EMAILS.includes(identifier),
  };
};
