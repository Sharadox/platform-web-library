import { LeadPage } from "@sharadox/platform-web-library/lead-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { testLeads } from "@sharadox/platform-web-library/test-fixture/lead-fixture";
import type { LeadState } from "@sharadox/lead-web-library/lead-query/type";
import type { Party } from "@sharadox/party-web-library/party/type";

/** The Leads area for a manager: two new leads (one without a client yet), one overdue follow-up, a quoted and a lost one. */
export default function LeadPageFixture() {
  const names = new Map(
    (["new", "following-up", "quoted", "lost"] as const).flatMap((state) =>
      testLeads(state).flatMap((lead) => (lead.partyId ? [[lead.partyId, lead.partyName!] as const] : [])),
    ),
  );
  const screen = createFixtureScreen({
    results: {
      "lead-list": (input: unknown) => ({ items: testLeads((input as { state: LeadState }).state), nextCursor: null }),
      "party-read": (input: unknown) => ({ name: names.get((input as { partyId: string }).partyId) }) as Party,
    },
  });
  return <LeadPage screen={screen} timeZone="Europe/Lisbon" now={new Date("2027-01-05T10:00:00Z")} />;
}
