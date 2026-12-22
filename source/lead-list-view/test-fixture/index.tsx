import { LeadListView } from "@sharadox/platform-web-library/lead-list-view";
import { testLeads } from "@sharadox/platform-web-library/test-fixture/lead-fixture";

/** Following Up in Portuguese for an account that may only read leads (no buttons). */
export default function LeadListViewFixture() {
  return (
    <LeadListView
      locale="pt"
      state="following-up"
      timeZone="Europe/Lisbon"
      now={new Date("2027-01-05T10:00:00Z")}
      leads={Promise.resolve({ items: testLeads("following-up"), nextCursor: null })}
      writable={Promise.resolve(false)}
      quotable={Promise.resolve(false)}
      perform={async () => ({ result: null })}
    />
  );
}
