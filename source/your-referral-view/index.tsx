"use client";
import { Suspense, use } from "react";
import { writeReferralAddress } from "@sharadox/referral-web-library/referral-link";
import { YourReferralSection } from "@sharadox/referral-web-library/your-referral-section";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { YourReferralViewProperties } from "@sharadox/platform-web-library/your-referral-view/type";

/** The section, with Ask for a Code once the account is known to may. */
function View({ ask, ...properties }: Omit<YourReferralViewProperties, "allowed"> & { ask: boolean }) {
  const { locale, perform, referrerPartyId, codes, summary, linkHome } = properties;
  return (
    <YourReferralSection
      locale={locale}
      codes={codes}
      summary={summary}
      linkAddress={(code) => writeReferralAddress(linkHome, code.code)}
      {...(ask
        ? {
            onAsk: () =>
              explainScreenAnswer(perform("referral-code-create", { referrerPartyId }), locale, REFERRAL_WORDS.refusal),
          }
        : {})}
    />
  );
}

/** The view once the way is there. */
function LoadedView({ allowed, ...properties }: YourReferralViewProperties) {
  return <View {...properties} ask={use(allowed).ask} />;
}

/**
 * Your Referrals' code section, a client's or referrer's own: referral-web-library's `YourReferralSection` (their
 * active codes, each with a copy button where it may be typed and its link with a copy button where it may arrive by
 * link, what it gives and earns, then their totals and tax withheld) with Ask for a Code when they have none, which
 * makes their code at once (`referral-code-create` for their own Party, `own-referral:create`: the company's
 * self-service) where the account may. Each part streams in by itself.
 *
 * @example
 * <YourReferralView locale="pt" perform={screen.perform} referrerPartyId={partyId} codes={codes} summary={summary}
 *   linkHome="https://luispiresdecor.com/pt" allowed={allowed} />
 */
export function YourReferralView(properties: YourReferralViewProperties) {
  return (
    <Suspense fallback={<View {...properties} ask={false} />}>
      <LoadedView {...properties} />
    </Suspense>
  );
}
