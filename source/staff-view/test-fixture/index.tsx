import { StaffView } from "@sharadox/platform-web-library/staff-view";
import { CONFIGURATION_FIXTURE_WORDS } from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import { testStaff, testTeams } from "@sharadox/platform-web-library/test-fixture/staff-fixture";

/** The staff in Portuguese, read-only. */
export default function StaffViewFixture() {
  return (
    <StaffView
      locale="pt"
      words={{ ...CONFIGURATION_FIXTURE_WORDS, "platform.team.fitters": "Montadores" }}
      currency="EUR"
      today="2027-01-05"
      staff={Promise.resolve(testStaff())}
      teams={Promise.resolve(testTeams())}
      writable={Promise.resolve(false)}
      perform={async () => ({ result: null })}
    />
  );
}
