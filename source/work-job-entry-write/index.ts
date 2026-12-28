import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import { STATE_TONES, WORK_WORDS, writeMoney } from "@sharadox/work-web-library/work-words";
import { documentFilePath } from "@sharadox/platform-web-library/document-file-path";
import { fillText } from "@sharadox/platform-web-library/feed-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { WorkEntry } from "@sharadox/platform-web-library/work-entry-list/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

const words = WORK_AREA_WORDS.entry;

/**
 * A job's approvals as the client's cards: one waiting for them (sent) says so and asks for a Review on its page; the
 * others show their state (Approved, Rejected, Withdrawn).
 *
 * @example
 * writeApprovalEntries(approvals, "en"); // [{ title: "Linen Fabric…", state: { text: "Waiting for Your Approval" }, … }]
 */
export function writeApprovalEntries(approvals: readonly ApprovalSummary[], locale: PlatformLocale): WorkEntry[] {
  return approvals.map((approval) => ({
    key: `approval-${approval.id}`,
    title: approval.title,
    href: `/${locale}/approval/${approval.id}`,
    ...(approval.state === "sent"
      ? {
          state: { text: say(words.approvalWaiting, locale), tone: "warning" as const },
          action: say(words.review, locale),
          primary: true,
        }
      : {
          state: {
            text: say(WORK_WORDS.approvalState[approval.state], locale),
            tone: STATE_TONES.approval[approval.state],
          },
        }),
  }));
}

/**
 * A job's documents as the client's cards: each quotation (its page, with the PDF, terms and answer), then the terms
 * of the quotation given (the accepted one, else the newest), as a PDF.
 *
 * @example
 * writeDocumentEntries(quotations, acceptedQuotation, "pt", screen.numberingStyle);
 */
export function writeDocumentEntries(
  quotations: readonly QuotationSummary[],
  withTerms: Quotation | null,
  locale: PlatformLocale,
  numberingStyle?: NumberingStyle,
): WorkEntry[] {
  const entries: WorkEntry[] = quotations.map((quotation) => ({
    key: `quotation-${quotation.id}`,
    title: fillText(words.quotationVersion, locale, {
      document: writeDocumentNumber("quotation", quotation.number, locale, numberingStyle),
      version: String(quotation.version),
    }),
    href: `/${locale}/quotation/${quotation.id}`,
    state: {
      text: say(WORK_WORDS.quotationState[quotation.state], locale),
      tone: STATE_TONES.quotation[quotation.state],
    },
    amount: writeMoney(quotation.total, locale),
  }));
  if (withTerms?.terms)
    entries.push({
      key: "terms",
      title: say(words.terms, locale),
      href: documentFilePath(withTerms.terms.fileId),
      details: [say(words.termsDetail, locale)],
      action: say(words.pdf, locale),
    });
  return entries;
}
