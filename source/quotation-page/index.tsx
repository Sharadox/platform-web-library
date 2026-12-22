import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import { WorkQuotationView } from "@sharadox/platform-web-library/work-quotation-view";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { QuotationPageProperties } from "@sharadox/platform-web-library/quotation-page/type";

/**
 * A quotation's page for its client (`/<locale>/quotation/<id>`, what the quotation email opens): the lines,
 * discounts and totals, the PDF, the terms, and Accept (typed name, terms, early start) or Decline, through
 * `quotation-read`, `quotation-accept` and `quotation-decline` (`own-work`, the account's Parties). Accepting needs a
 * signed-in account linked to the client: a visitor arriving by the email's `?link=` without a session is asked to
 * sign in with that email (no operation reads a quotation by its link yet, so nothing of it shows before), then comes
 * back here.
 *
 * @example
 * // src/app/[locale]/(platform)/quotation/[id]/page.tsx
 * <QuotationPage screen={screen} quotationId={(await params).id} signInHref={signInAddress(path)} />
 */
export function QuotationPage({ screen, quotationId, signInHref, termsHref }: QuotationPageProperties) {
  const { locale, perform } = screen;
  const quotation = handleRejection(screen.read<Quotation>("quotation-read", { quotationId }));
  return (
    <PlatformSection
      id="quotation"
      title={say(WORK_AREA_WORDS.section.oneQuotation, locale)}
      hideTitle
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
    >
      <WorkSignInGate locale={locale} access={readWorkAccess(quotation)} signInHref={signInHref}>
        <WorkQuotationView
          locale={locale}
          perform={perform}
          quotation={quotation}
          {...(termsHref ? { termsHref } : {})}
        />
      </WorkSignInGate>
    </PlatformSection>
  );
}
