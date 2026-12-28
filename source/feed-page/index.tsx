import { FeedBoard, FeedBoardFallback } from "@sharadox/platform-web-library/feed-board";
import { readFeedNotes } from "@sharadox/platform-web-library/feed-note-read";
import { readFeedMaterials } from "@sharadox/platform-web-library/feed-material-read";
import { readFeedClientNames } from "@sharadox/platform-web-library/feed-client-read";
import { operationFeedInput } from "@sharadox/platform-web-library/feed-filter-apply";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { FeedPageProperties } from "@sharadox/platform-web-library/feed-page/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** The feed page's sections, for its side menu (`platformAreas({ sections: { feed: … } })`). */
export const FEED_SECTIONS: readonly { key: string; label: PlatformText }[] = [
  { key: "now", label: WORK_WORDS.feed.now },
  { key: "next", label: WORK_WORDS.feed.next },
  { key: "on-hold", label: WORK_WORDS.feed.onHold },
  { key: "assigned-to-others", label: WORK_WORDS.feed.assignedToOthers },
];

/** The feed of an account that may not read it, never asked: nothing to do. */
const NO_FEED: PlatformFeed = {
  feed: { now: [], next: [], onHold: [], assignedToOthers: [] },
  names: { taskTypes: {}, items: {} },
};

/**
 * The person's home feed, `/<locale>/feed`, made for the phone first: Now, Next, On Hold and Assigned to Others
 * (the work library's `FeedView`), with the filters kept in the address: work types (the person's own by default,
 * or Every Work Type), task type, job, client, person, urgency, priority and deadline; never Role. It reads
 * `feed-read` with every filter it takes (the deadline and Lower Priority are narrowed in the page),
 * `work-type-list` and `staff-list` for the chips (refused: the feed's own work types, no people), `party-read` for
 * the clients' names, `task-material-list` for each task's materials (one read per job, `readFeedMaterials`), `task-note-list` for each task's notes with their authors (`readFeedNotes`), `time-entry-running-read`, whether the person may record time and whether they may put a task
 * first (`priority:write`) and add notes (`task:write` or `assigned-task:write`); it does `task-start`, `task-finish`,
 * `task-hold`, `task-resume`, `task-first-put`, `time-entry-start` and `task-update` (More's Add Note). On the server,
 * awaiting nothing: the feed fills in inside its own section.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/feed/page.tsx
 * export default async function Page({ params, searchParams }) {
 *   return <FeedPage screen={await readScreen(params)} filter={readFeedFilter(await searchParams)} />;
 * }
 */
export function FeedPage({ screen, filter, staffMemberId }: FeedPageProperties) {
  const { locale } = screen;
  // Each read only for an account that may do it (never a refusal sent with the page): an account without the feed
  // sees none of it; who may not list the work types or the staff still gets the feed's own work types, and no people.
  const seen = screen.mayRead?.("feed-read") ?? Promise.resolve(true);
  const feed = readReached<PlatformFeed>(screen, "feed-read", operationFeedInput(filter, locale), NO_FEED);
  const workTypes = readReached<{ items: { id: string }[] }>(screen, "work-type-list", {}, { items: [] })
    .then(({ items }) => items.map(({ id }) => id))
    .catch((): string[] => []);
  const people = readReached<{ items: { name: string; accountId: string | null }[] }>(
    screen,
    "staff-list",
    {},
    { items: [] },
  )
    .then(({ items }) =>
      Object.fromEntries(items.flatMap(({ name, accountId }) => (accountId ? [[accountId, name] as const] : []))),
    )
    .catch(() => ({}));
  const timer = readReached<TimeEntry | null>(screen, "time-entry-running-read", {}, null).catch(() => null);
  const mayPutFirst = screen.may("priority", "write");
  const mayNote = Promise.all([screen.may("task", "write"), screen.may("assigned-task", "write")]).then((ways) =>
    ways.some(Boolean),
  );
  const mayTime = Promise.all([screen.may("time-entry", "create"), screen.may("assigned-task", "write")]).then((ways) =>
    ways.some(Boolean),
  );
  return (
    <>
      <PageFollower />
      <MayShow allowed={seen} loading={PLATFORM_WORDS.common.loading[locale]}>
        <PlatformSection
          id="feed"
          title={PLATFORM_WORDS.area.feed[locale]}
          description={null}
          hideTitle
          loading={PLATFORM_WORDS.common.loading[locale]}
          unavailable={PLATFORM_WORDS.common.unavailable[locale]}
          fallback={<FeedBoardFallback locale={locale} feed={feed} />}
        >
          <FeedBoard
            locale={locale}
            perform={screen.perform}
            feed={feed}
            clients={readFeedClientNames(screen, feed)}
            materials={readFeedMaterials(screen, feed)}
            notes={readFeedNotes(screen, feed)}
            workTypes={workTypes}
            people={people}
            timer={timer}
            mayTime={mayTime}
            mayPutFirst={mayPutFirst}
            mayNote={mayNote}
            filter={filter}
            jobHref={`/${locale}/job/`}
            {...(staffMemberId ? { staffMemberId } : {})}
          />
        </PlatformSection>
      </MayShow>
    </>
  );
}
