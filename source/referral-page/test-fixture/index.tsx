import { platformAreas, PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { REFERRAL_SECTIONS, ReferralPage } from "@sharadox/platform-web-library/referral-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { CODES, COMMISSIONS, PAYOUTS, REFERRERS } from "@sharadox/platform-web-library/test-fixture/referral-data";

const screen = createFixtureScreen({
  results: {
    "referral-code-list": { items: CODES, nextCursor: null },
    "commission-list": (input: unknown) => ({
      items: COMMISSIONS.filter((commission) => commission.state === (input as { state: string }).state),
      nextCursor: null,
    }),
    "commission-payout-list": { items: PAYOUTS, nextCursor: null },
    "party-list": { items: REFERRERS.map(({ value, label }) => ({ id: value, name: label })), nextCursor: null },
  },
});

/** A manager's Referrals page: two referrers' codes, their commissions and payouts (cash with withholding, credit). */
export default function ReferralPageFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: PLATFORM_AREAS.map((area) => area.key).filter((key) => key !== "work" && key !== "yourReferral"),
    sections: { referral: REFERRAL_SECTIONS.map(({ key, label }) => ({ key, label: label.en })) },
  });
  return (
    <PlatformShell locale="en" areas={areas}>
      <ReferralPage
        screen={screen}
        currency="EUR"
        today="2026-12-21"
        linkHome="https://luispiresdecor.com/en"
        payoutKinds={["cash", "credit"]}
      />
    </PlatformShell>
  );
}
