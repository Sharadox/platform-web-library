import { CommissionLedger } from "@sharadox/platform-web-library/commission-ledger";
import { PayoutLedger } from "@sharadox/platform-web-library/payout-ledger";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { REFERRAL_AREA_WORDS } from "@sharadox/platform-web-library/referral-area-words";
import { ReferralCodeLedger } from "@sharadox/platform-web-library/referral-code-ledger";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import type { Commission, CommissionPayout, ReferralCode } from "@sharadox/referral-web-library/referral/type";
import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { ReferralPageProperties } from "@sharadox/platform-web-library/referral-page/type";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** The Referrals page's sections, in order, for its side menu. */
export const REFERRAL_SECTIONS: readonly PlatformPageSection[] = [
  { key: "code", label: REFERRAL_AREA_WORDS.section.code, text: REFERRAL_AREA_WORDS.description.code },
  {
    key: "commission",
    label: REFERRAL_AREA_WORDS.section.commission,
    text: REFERRAL_AREA_WORDS.description.commission,
  },
  { key: "payout", label: REFERRAL_AREA_WORDS.section.payout, text: REFERRAL_AREA_WORDS.description.payout },
];

const LIMIT = 100;

/**
 * The Referrals area's page (`/<locale>/referral`), for the site's route: Codes (`referral-code-list`, with Add Code
 * for a referrer chosen among `party-list`'s referrers, Edit, Disable, Enable), Commissions (`commission-list` earned,
 * then not yet earned: earned ones paid out together, or canceled) and Payouts (`commission-payout-list`: cash with
 * the referrer's document and the tax withheld, or credit; Mark Paid, Delete Payout). Every read goes through the
 * registry and streams into its own section; what is shown and enabled follows `screen.may` (the server still
 * refuses).
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * <ReferralPage screen={screen} currency="EUR" today={today} linkHome="https://luispiresdecor.com/pt" />
 */
export function ReferralPage({ screen, currency, today, linkHome, defaults, payoutKinds }: ReferralPageProperties) {
  const { locale } = screen;
  const words = {
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  };
  const items = <Item,>(name: string, input: object) =>
    handleRejection(screen.read<Page<Item>>(name, { ...input, limit: LIMIT }).then((page) => page.items));
  // The referrers to choose from are staff's (`referral:read`): a referrer reading their own codes gets none, never asked.
  const referrers = handleRejection(
    readAllowed(screen.may("referral", "read"), () => items<PartySummary>("party-list", { role: "referrer" }), []).then(
      (parties) => parties.map((party) => ({ value: party.id, label: party.name })),
    ),
  );
  const codes = items<ReferralCode>("referral-code-list", {});
  const commissions = handleRejection(
    Promise.all([
      items<Commission>("commission-list", { state: "earned" }),
      items<Commission>("commission-list", { state: "pending" }),
    ]).then((lists) => lists.flat()),
  );
  const payouts = items<CommissionPayout>("commission-payout-list", {});
  const [create, write, remove] = (["create", "write", "delete"] as const).map((way) => screen.may("referral", way));
  const codeWays = Promise.all([create!, write!]).then(([create, write]) => ({ create, write }));
  const commissionWays = write!.then((write) => ({ payout: write, cancel: write }));
  const payoutWays = Promise.all([write!, remove!]).then(([write, remove]) => ({ write, delete: remove }));
  const section = (key: "code" | "commission" | "payout") => ({
    id: key,
    title: say(REFERRAL_AREA_WORDS.section[key], locale),
    description: say(REFERRAL_AREA_WORDS.description[key], locale),
    ...words,
  });

  return (
    <>
      <PageFollower />
      <PlatformSection {...section("code")}>
        <ReferralCodeLedger
          locale={locale}
          currency={currency}
          today={today}
          perform={screen.perform}
          codes={codes}
          referrers={referrers}
          allowed={codeWays}
          linkHome={linkHome}
          {...(defaults ? { defaults } : {})}
        />
      </PlatformSection>
      <PlatformSection {...section("commission")}>
        <CommissionLedger
          hideTitle
          locale={locale}
          commissions={commissions}
          referrers={referrers}
          perform={screen.perform}
          allowed={commissionWays}
          {...(payoutKinds ? { payoutKinds } : {})}
        />
      </PlatformSection>
      <PlatformSection {...section("payout")}>
        <PayoutLedger
          hideTitle
          locale={locale}
          payouts={payouts}
          referrers={referrers}
          perform={screen.perform}
          allowed={payoutWays}
        />
      </PlatformSection>
    </>
  );
}
