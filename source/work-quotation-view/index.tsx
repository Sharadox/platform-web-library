"use client";
import { DOCUMENT_NUMBER_TYPES } from "@sharadox/platform-web-library/document-number-write";
import { Suspense, use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { useToast } from "@sharadox/interface-web-library/toast";
import { Card } from "@sharadox/interface-web-library/card";
import { useRouter } from "next/navigation";
import { ReferralCodeField } from "@sharadox/referral-web-library/referral-code-field";
import {
  discountWords,
  explainReferralRefusal,
  REFERRAL_WORDS,
  say,
} from "@sharadox/referral-web-library/referral-words";
import { QuotationClientView } from "@sharadox/work-web-library/quotation-client-view";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { documentFilePath } from "@sharadox/platform-web-library/document-file-path";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import styles from "./index.module.scss";
import type { ReferralCodeApplied } from "@sharadox/referral-web-library/referral-code-field/type";
import type { WorkQuotationViewProperties } from "@sharadox/platform-web-library/work-quotation-view/type";

/** No code read: the field, as for a job without one. */
const NO_CODE = Promise.resolve(null);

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

/** What the coupon does, in words: the code typed set on the job, or the code applied taken away. */
function useCoupon({ locale, perform }: Pick<WorkQuotationViewProperties, "locale" | "perform">, jobId: string) {
  const router = useRouter();
  const { notify } = useToast();
  /** The quotation sent again as a new version (its page opens), or read again in place when none was needed. */
  const open = (quotationId: string | null) =>
    quotationId ? router.push(`/${locale}/quotation/${quotationId}`) : router.refresh();
  return {
    apply: async (code: string): Promise<ReferralCodeApplied | { reason: string }> => {
      const answer = await perform("job-referral-set", { jobId, code, arrival: "coupon" });
      if (isRefusal(answer)) {
        const known = Object.hasOwn(REFERRAL_WORDS.refusal, answer.reason);
        return { reason: known ? answer.reason : explainPlatformRefusal(answer, locale) };
      }
      const applied = answer.result as ReferralCodeApplied & { quotationId: string | null };
      notify(say(REFERRAL_WORDS.code.applied, locale), "success");
      open(applied.quotationId);
      return { code: applied.code, discount: applied.discount };
    },
    remove: async (): Promise<boolean> => {
      const answer = await perform("job-referral-delete", { jobId });
      if (isRefusal(answer)) {
        const known = Object.hasOwn(REFERRAL_WORDS.refusal, answer.reason);
        notify(known ? explainReferralRefusal(answer, locale) : explainPlatformRefusal(answer, locale), "error");
        return false;
      }
      notify(say(REFERRAL_WORDS.code.cleared, locale), "success");
      open((answer.result as { quotationId: string | null }).quotationId);
      return true;
    },
  };
}

/** A code already applied to the job: its text and what it gives, with Remove Code (`job-referral-delete`). */
function AppliedCode({
  locale,
  applied,
  onRemove,
}: {
  locale: WorkQuotationViewProperties["locale"];
  applied: ReferralCodeApplied;
  onRemove: () => Promise<boolean>;
}) {
  const [pending, setPending] = useState(false);
  return (
    <div className={styles.applied}>
      <div className={styles.code}>
        <span className={styles.label}>{say(REFERRAL_WORDS.code.code, locale)}</span>
        <strong>{applied.code}</strong>
        <span className={styles.label}>{discountWords(applied.discount, locale)}</span>
      </div>
      <Button
        type="button"
        look="secondary"
        icon="trash"
        pending={pending}
        pendingLabel={say(REFERRAL_WORDS.common.loading, locale)}
        onClick={async () => {
          setPending(true);
          if (!(await onRemove())) setPending(false);
        }}
      >
        {say(REFERRAL_WORDS.code.clear, locale)}
      </Button>
    </div>
  );
}

/**
 * A coupon for a sent quotation: the code typed is set on the job (`job-referral-set`, as a `coupon`), which sends the
 * quotation again as a new version with its discount, and that version's page opens, saying so; a code already
 * applied shows instead of the field, with Remove Code (`job-referral-delete`, again a new version).
 */
function Coupon({
  locale,
  perform,
  jobId,
  referral,
}: Pick<WorkQuotationViewProperties, "locale" | "perform"> & {
  jobId: string;
  referral: Promise<ReferralCodeApplied | null>;
}) {
  const coupon = useCoupon({ locale, perform }, jobId);
  const applied = use(referral);
  return (
    <Card>
      {applied ? (
        <AppliedCode locale={locale} applied={applied} onRemove={coupon.remove} />
      ) : (
        <ReferralCodeField locale={locale} remembered={false} onApply={coupon.apply} />
      )}
    </Card>
  );
}

/** The view once the quotation is in, so its PDF and terms are known; a sent one takes a coupon. */
function LoadedView({
  locale,
  perform,
  quotation,
  termsHref,
  referral = NO_CODE,
  numberingStyle,
}: WorkQuotationViewProperties) {
  const found = use(quotation);
  return (
    <>
      <QuotationClientView
        locale={locale}
        quotation={quotation}
        {...(found.terms ? { termsHref: documentFilePath(found.terms.fileId) } : termsHref ? { termsHref } : {})}
        {...(found.file ? { pdfHref: documentFilePath(found.file.fileId) } : {})}
        {...(numberingStyle === "code" ? { documentName: DOCUMENT_NUMBER_TYPES.quotation.code } : {})}
        {...answersTo({ locale, perform }, found.id)}
      />
      {found.state === "sent" && (
        <Suspense>
          <Coupon locale={locale} perform={perform} jobId={found.jobId} referral={referral} />
        </Suspense>
      )}
    </>
  );
}

/**
 * A quotation for its client, wired to the registry: work-web-library's `QuotationClientView` (the lines, discounts,
 * taxes and totals, the PDF and the terms it was sent with, `/file/<id>.pdf`, else the site's terms page, else no terms
 * link), and while it
 * is sent, Accept (the typed name, the terms ticked, the early start choice: `quotation-accept`, the proof from the
 * session) or Decline with a reason (`quotation-decline`), and a referral code typed as a coupon (`job-referral-set`:
 * the quotation is sent again as a new version with its discount, which opens), or the code applied
 * (`job-referral-code-read`) with Remove Code (`job-referral-delete`). Each answer shows at once and goes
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
