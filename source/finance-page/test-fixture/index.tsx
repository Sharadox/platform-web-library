import { platformAreas, PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";
import { FINANCE_SECTIONS, FinancePage } from "@sharadox/platform-web-library/finance-page";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  DRAFT_INVOICES,
  INVOICES,
  OVERDUE_REQUEST,
  PARTLY_PAID_REQUEST,
  PARTY_NAMES,
  PAYMENTS,
  SENT_REQUEST,
} from "@sharadox/platform-web-library/test-fixture/finance-data";

const BY_STATE: Record<string, unknown[]> = {
  overdue: [OVERDUE_REQUEST],
  "partly-paid": [PARTLY_PAID_REQUEST],
  sent: [SENT_REQUEST],
};

const screen = createFixtureScreen({
  results: {
    "payment-request-list": (input: unknown) => ({
      items: BY_STATE[(input as { state: string }).state],
      nextCursor: null,
    }),
    "payment-list": { items: PAYMENTS, nextCursor: null },
    "invoice-list": (input: unknown) => ({
      items: (input as { states?: string[] }).states ? DRAFT_INVOICES : INVOICES,
      nextCursor: null,
    }),
    "party-read": (input: unknown) => ({ name: PARTY_NAMES[(input as { partyId: string }).partyId] }),
  },
});

/** A manager's Finance page in December 2026: requests owed, payments, documents, a refund and a dispute. */
export default function FinancePageFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: PLATFORM_AREAS.map((area) => area.key).filter((key) => key !== "work" && key !== "yourReferral"),
    sections: { finance: FINANCE_SECTIONS.map(({ key, label }) => ({ key, label: label.en })) },
  });
  return (
    <PlatformShell locale="en" areas={areas}>
      <FinancePage screen={screen} currency="EUR" today="2026-12-21" />
    </PlatformShell>
  );
}
