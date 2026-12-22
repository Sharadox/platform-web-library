import { StaffView } from "@sharadox/platform-web-library/staff-view";
import { CONFIGURATION_FIXTURE_WORDS } from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import { testStaff, testTeams, testWorkTypes } from "@sharadox/platform-web-library/test-fixture/staff-fixture";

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
      workTypes={Promise.resolve(testWorkTypes())}
      writable={Promise.resolve(false)}
      linkable={Promise.resolve(false)}
      perform={async () => ({ result: null })}
    />
  );
}
