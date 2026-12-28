import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import { FEED_SECTIONS, FeedPage } from "@sharadox/platform-web-library/feed-page";
import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { readRunningTimer } from "@sharadox/platform-web-library/running-timer-read";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  FIXTURE_CLIENTS,
  FIXTURE_FEED,
  FIXTURE_RUNNING_ENTRY,
  FIXTURE_STAFF,
  FIXTURE_TASK_MATERIALS,
  FIXTURE_WORK_TYPE_LIST,
  fixtureNow,
} from "@sharadox/platform-web-library/test-fixture/feed-data";
import { TimerBar } from "@sharadox/platform-web-library/timer-bar";

/** The feed page's screen: its reads answered as the operations answer them (a unit test checks they are). */
export const FEED_PAGE_SCREEN = createFixtureScreen({
  results: {
    "feed-read": FIXTURE_FEED,
    "party-read": (input: unknown) => ({ name: FIXTURE_CLIENTS[(input as { partyId: string }).partyId] }),
    "time-entry-running-read": FIXTURE_RUNNING_ENTRY,
    "work-type-list": { items: FIXTURE_WORK_TYPE_LIST, nextCursor: null },
    "staff-list": FIXTURE_STAFF,
    "task-material-list": (input: unknown) => ({
      items: FIXTURE_TASK_MATERIALS.filter(({ jobId }) => jobId === (input as { jobId: string }).jobId),
      nextCursor: null,
    }),
  },
  words: { "platform.warehouse.workshop": "Workshop" },
  // A manufacturer (Nilson): no priority:write, so Put First is refused.
  denied: ["priority:write"],
});

/** A manufacturer's feed (Nilson's, by his own work types) in the platform's frame: the running timer on top, the filters, then each section. */
export default function FeedPageFixture() {
  const areas = platformAreas({
    locale: "en",
    allowed: ["feed", "scan", "job"],
    sections: { feed: FEED_SECTIONS.map(({ key, label }) => ({ key, label: label.en })) },
  });
  return (
    <PlatformShell
      locale="en"
      areas={areas}
      top={
        <TimerBar
          locale="en"
          timer={readRunningTimer(FEED_PAGE_SCREEN)}
          perform={FEED_PAGE_SCREEN.perform}
          jobHref="/en/job/"
          now={fixtureNow}
        />
      }
    >
      <FeedPage screen={FEED_PAGE_SCREEN} filter={EMPTY_FEED_FILTER} staffMemberId="staff-nilson" />
    </PlatformShell>
  );
}
