import { CommissionLedger } from "@sharadox/platform-web-library/commission-ledger";
import { PayoutLedger } from "@sharadox/platform-web-library/payout-ledger";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { REFERRAL_AREA_WORDS } from "@sharadox/platform-web-library/referral-area-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { YourReferralView } from "@sharadox/platform-web-library/your-referral-view";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type {
  Commission,
  CommissionPayout,
  ReferralCode,
  ReferrerSummary,
} from "@sharadox/referral-web-library/referral/type";
import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { YourReferralPageProperties } from "@sharadox/platform-web-library/your-referral-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** The Your Referrals page's sections, in order, for its side menu. */
export const YOUR_REFERRAL_SECTIONS: readonly PlatformPageSection[] = [
  { key: "code", label: REFERRAL_AREA_WORDS.own.code, text: REFERRAL_AREA_WORDS.ownDescription.code },
  { key: "commission", label: REFERRAL_AREA_WORDS.own.commission, text: REFERRAL_AREA_WORDS.ownDescription.commission },
  { key: "payout", label: REFERRAL_AREA_WORDS.own.payout, text: REFERRAL_AREA_WORDS.ownDescription.payout },
];

/**
 * The Your Referrals page (`/<locale>/your-referral`), a client's or referrer's own, for the site's route: their codes
 * and links with copy buttons (each only where the code allows it), what each gives and earns and their totals, or
 * Ask for a Code (`referral-code-create`, where `own-referral:create` allows it); then their commissions and payouts
 * (cash with the tax withheld, or credit), read-only. Every read names their own Party (`referral-code-list`,
 * `referrer-summary-read`, `commission-list`, `commission-payout-list`), so a staff member who is also a referrer sees
 * only their own; the registry's `own-referral` scope refuses anyone else's.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * <YourReferralPage screen={screen} referrerPartyId={partyId} linkHome="https://luispiresdecor.com/pt" />
 */
export function YourReferralPage({ screen, referrerPartyId, linkHome }: YourReferralPageProperties) {
  const { locale } = screen;
  const words = {
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  };
  const own = { referrerPartyId, limit: 100 };
  const items = <Item,>(name: string) => handleRejection(screen.read<Page<Item>>(name, own).then((page) => page.items));
  const summary = handleRejection(screen.read<ReferrerSummary>("referrer-summary-read", { referrerPartyId }));
  const allowed = screen.may("own-referral", "create").then((ask) => ({ ask }));
  const title = (key: "code" | "commission" | "payout") => say(REFERRAL_AREA_WORDS.own[key], locale);

  return (
    <>
      <PageFollower />
      <PlatformSection
        id="code"
        title={title("code")}
        description={say(REFERRAL_AREA_WORDS.ownDescription.code, locale)}
        {...words}
      >
        <YourReferralView
          locale={locale}
          perform={screen.perform}
          referrerPartyId={referrerPartyId}
          codes={items<ReferralCode>("referral-code-list")}
          summary={summary}
          linkHome={linkHome}
          allowed={allowed}
        />
      </PlatformSection>
      <PlatformSection
        id="commission"
        title={title("commission")}
        description={say(REFERRAL_AREA_WORDS.ownDescription.commission, locale)}
        {...words}
      >
        <CommissionLedger locale={locale} commissions={items<Commission>("commission-list")} />
      </PlatformSection>
      <PlatformSection
        id="payout"
        title={title("payout")}
        description={say(REFERRAL_AREA_WORDS.ownDescription.payout, locale)}
        {...words}
      >
        <PayoutLedger locale={locale} payouts={items<CommissionPayout>("commission-payout-list")} />
      </PlatformSection>
    </>
  );
}
