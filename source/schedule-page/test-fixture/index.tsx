import { SchedulePage } from "@sharadox/platform-web-library/schedule-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { SCHEDULE_WORDS_FIXTURE } from "../../test-fixture/schedule-fixture";
import { SCHEDULE_RESULTS } from "./results";

/** A manager's Schedule in January 2027: an installation, a measuring visit, a collection waiting for the client. */
export default function SchedulePageFixture() {
  return (
    <SchedulePage
      screen={createFixtureScreen({ results: SCHEDULE_RESULTS, words: SCHEDULE_WORDS_FIXTURE })}
      timeZone="Europe/Lisbon"
      scheduling={{ slotMinutes: 120, slotsOffered: 3 }}
      today="2027-01-11"
    />
  );
}
