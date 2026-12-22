"use client";
import { Suspense, use } from "react";
import { QuotationClientView } from "@sharadox/work-web-library/quotation-client-view";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { documentFilePath } from "@sharadox/platform-web-library/document-file-path";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { WorkQuotationViewProperties } from "@sharadox/platform-web-library/work-quotation-view/type";

const NEVER = new Promise<Quotation>(() => {});

/** The answers to a quotation through the registry, refusals in words. */
function answersTo({ locale, perform }: Pick<WorkQuotationViewProperties, "locale" | "perform">, quotationId: string) {
  return {
    onAccept: (accept: { typedName: string; earlyStart: boolean }) =>
      explainScreenAnswer(perform("quotation-accept", { quotationId, ...accept }), locale, WORK_WORDS.refusal),
    onDecline: (reason: string | null) =>
      explainScreenAnswer(
        perform("quotation-decline", { quotationId, ...(reason ? { reasonText: reason } : {}) }),
        locale,
        WORK_WORDS.refusal,
      ),
  };
}

/** The view once the quotation is in, so its PDF and terms are known. */
function LoadedView({ locale, perform, quotation, termsHref }: WorkQuotationViewProperties) {
  const found = use(quotation);
  return (
    <QuotationClientView
      locale={locale}
      quotation={quotation}
      {...(found.terms ? { termsHref: documentFilePath(found.terms.fileId) } : termsHref ? { termsHref } : {})}
      {...(found.file ? { pdfHref: documentFilePath(found.file.fileId) } : {})}
      {...answersTo({ locale, perform }, found.id)}
    />
  );
}

/**
 * A quotation for its client, wired to the registry: work-web-library's `QuotationClientView` (the lines, discounts,
 * taxes and totals, the PDF and the terms it was sent with, `/file/<id>.pdf`, else the site's terms page, else no terms
 * link), and while it
 * is sent, Accept (the typed name, the terms ticked, the early start choice: `quotation-accept`, the proof from the
 * session) or Decline with a reason (`quotation-decline`). Each answer shows at once and goes back when refused, in
 * words. While on its way, the view's own skeleton.
 *
 * @example
 * <WorkQuotationView locale="pt" perform={screen.perform} quotation={quotation} termsHref="/pt/termos" />
 */
export function WorkQuotationView(properties: WorkQuotationViewProperties) {
  return (
    <Suspense
      fallback={
        <QuotationClientView
          locale={properties.locale}
          quotation={NEVER}
          {...(properties.termsHref ? { termsHref: properties.termsHref } : {})}
          {...answersTo(properties, "")}
        />
      }
    >
      <LoadedView {...properties} />
    </Suspense>
  );
}
