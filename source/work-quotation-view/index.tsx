"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { useRouter } from "next/navigation";
import { ReferralCodeField } from "@sharadox/referral-web-library/referral-code-field";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { QuotationClientView } from "@sharadox/work-web-library/quotation-client-view";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { documentFilePath } from "@sharadox/platform-web-library/document-file-path";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { ReferralValue } from "@sharadox/referral-web-library/referral/type";
import type { WorkQuotationViewProperties } from "@sharadox/platform-web-library/work-quotation-view/type";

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

/**
 * A coupon for a sent quotation: the code typed is set on the job (`job-referral-set`, as a `coupon`), which sends the
 * quotation again as a new version with its discount, and that version's page opens.
 */
function Coupon({
  locale,
  perform,
  jobId,
}: Pick<WorkQuotationViewProperties, "locale" | "perform"> & { jobId: string }) {
  const router = useRouter();
  return (
    <Card>
      <ReferralCodeField
        locale={locale}
        remembered={false}
        onApply={async (code) => {
          const answer = await perform("job-referral-set", { jobId, code, arrival: "coupon" });
          if (isRefusal(answer)) {
            const known = Object.hasOwn(REFERRAL_WORDS.refusal, answer.reason);
            return { reason: known ? answer.reason : explainPlatformRefusal(answer, locale) };
          }
          const applied = answer.result as { code: string; discount: ReferralValue; quotationId: string | null };
          if (applied.quotationId) router.push(`/${locale}/quotation/${applied.quotationId}`);
          else router.refresh();
          return { code: applied.code, discount: applied.discount };
        }}
      />
    </Card>
  );
}

/** The view once the quotation is in, so its PDF and terms are known; a sent one takes a coupon. */
function LoadedView({ locale, perform, quotation, termsHref }: WorkQuotationViewProperties) {
  const found = use(quotation);
  return (
    <>
      <QuotationClientView
        locale={locale}
        quotation={quotation}
        {...(found.terms ? { termsHref: documentFilePath(found.terms.fileId) } : termsHref ? { termsHref } : {})}
        {...(found.file ? { pdfHref: documentFilePath(found.file.fileId) } : {})}
        {...answersTo({ locale, perform }, found.id)}
      />
      {found.state === "sent" && <Coupon locale={locale} perform={perform} jobId={found.jobId} />}
    </>
  );
}

/**
 * A quotation for its client, wired to the registry: work-web-library's `QuotationClientView` (the lines, discounts,
 * taxes and totals, the PDF and the terms it was sent with, `/file/<id>.pdf`, else the site's terms page, else no terms
 * link), and while it
 * is sent, Accept (the typed name, the terms ticked, the early start choice: `quotation-accept`, the proof from the
 * session) or Decline with a reason (`quotation-decline`), and a referral code typed as a coupon (`job-referral-set`:
 * the quotation is sent again as a new version with its discount, which opens). Each answer shows at once and goes
 * back when refused, in words. While on its way, the view's own skeleton.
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
          quotation={properties.quotation}
          {...(properties.termsHref ? { termsHref: properties.termsHref } : {})}
          {...answersTo(properties, "")}
        />
      }
    >
      <LoadedView {...properties} />
    </Suspense>
  );
}
