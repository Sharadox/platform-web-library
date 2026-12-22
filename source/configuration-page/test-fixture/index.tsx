import { ConfigurationPage } from "@sharadox/platform-web-library/configuration-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  CONFIGURATION_FIXTURE_WORDS,
  testWorkConfiguration,
} from "@sharadox/platform-web-library/test-fixture/configuration-fixture";
import { testWarehouses } from "@sharadox/platform-web-library/test-fixture/stock-fixture";
import { testStaff, testTeams, testWorkTypes } from "@sharadox/platform-web-library/test-fixture/staff-fixture";

/** The Configuration area for the administrator: every section. */
export default function ConfigurationPageFixture() {
  const staff = testStaff();
  const screen = createFixtureScreen({
    words: CONFIGURATION_FIXTURE_WORDS,
    results: {
      "configuration-read": testWorkConfiguration(),
      "warehouse-list": { items: testWarehouses(), nextCursor: null },
      "staff-list": { items: staff, nextCursor: null },
      "staff-read": (input: unknown) =>
        staff.find(({ id }) => id === (input as { staffMemberId: string }).staffMemberId),
      "team-list": { items: testTeams(), nextCursor: null },
      "work-type-list": { items: testWorkTypes(), nextCursor: null },
    },
  });
  return (
    <ConfigurationPage screen={screen} currency="EUR" timeZone="Europe/Lisbon" now={new Date("2027-01-05T10:00:00Z")} />
  );
}
