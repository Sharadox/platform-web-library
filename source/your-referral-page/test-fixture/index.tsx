import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { YOUR_REFERRAL_SECTIONS, YourReferralPage } from "@sharadox/platform-web-library/your-referral-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { PARTY } from "@sharadox/platform-web-library/test-fixture/finance-data";
import { CODES, COMMISSIONS, PAYOUTS, SUMMARY } from "@sharadox/platform-web-library/test-fixture/referral-data";

const screen = createFixtureScreen({
  results: {
    "referral-code-list": { items: CODES.slice(0, 1), nextCursor: null },
    "referrer-summary-read": SUMMARY,
    "commission-list": { items: COMMISSIONS.slice(0, 2), nextCursor: null },
    "commission-payout-list": { items: PAYOUTS.slice(0, 1), nextCursor: null },
  },
});

/** A referrer's own page (Rui Costa, a client too): his code and link, totals, commissions and a cash payout. */
export default function YourReferralPageFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: ["work", "yourReferral"],
    sections: { yourReferral: YOUR_REFERRAL_SECTIONS.map(({ key, label }) => ({ key, label: label.en })) },
  });
  return (
    <PlatformShell locale="en" areas={areas}>
      <YourReferralPage screen={screen} referrerPartyId={PARTY.rui} linkHome="https://luispiresdecor.com/en" />
    </PlatformShell>
  );
}
