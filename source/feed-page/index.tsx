import { FeedBoard, FeedBoardFallback } from "@sharadox/platform-web-library/feed-board";
import { readFeedClientNames } from "@sharadox/platform-web-library/feed-client-read";
import { operationFeedFilter } from "@sharadox/platform-web-library/feed-filter-apply";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { FeedPageProperties } from "@sharadox/platform-web-library/feed-page/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The feed page's sections, for its side menu (`platformAreas({ sections: { feed: … } })`). */
export const FEED_SECTIONS: readonly { key: string; label: PlatformText }[] = [
  { key: "now", label: WORK_WORDS.feed.now },
  { key: "next", label: WORK_WORDS.feed.next },
  { key: "on-hold", label: WORK_WORDS.feed.onHold },
  { key: "assigned-to-others", label: WORK_WORDS.feed.assignedToOthers },
];

/**
 * The person's home feed, `/<locale>/feed`, made for the phone first: Now, Next, On Hold and Assigned to Others
 * (the work library's `FeedView`), with the filter bar kept in the address (work type, job, client, deadline,
 * priority, person; never Role). It reads `feed-read` (narrowed by work type; the rest is narrowed in the page),
 * `party-read` for the clients' names, `time-entry-running-read` and whether the person may record time; it does
 * `task-start`, `task-finish`, `task-hold`, `task-resume`, `task-first-put` and `time-entry-start`. On the server,
 * awaiting nothing: the feed fills in inside its own section.
 *
 * @example
 * // src/app/[locale]/(platform)/feed/page.tsx
 * export default async function Page({ params, searchParams }) {
 *   return <FeedPage screen={await readScreen(params)} filter={readFeedFilter(await searchParams)} />;
 * }
 */
export function FeedPage({ screen, filter, staffMemberId }: FeedPageProperties) {
  const { locale } = screen;
  const feed = screen.read<PlatformFeed>("feed-read", { filter: operationFeedFilter(filter), locale });
  const timer = screen.read<TimeEntry | null>("time-entry-running-read", {}).catch(() => null);
  const mayTime = Promise.all([screen.may("time-entry", "create"), screen.may("assigned-task", "write")]).then((ways) =>
    ways.some(Boolean),
  );
  return (
    <PlatformSection
      id="feed"
      title={PLATFORM_WORDS.area.feed[locale]}
      hideTitle
      loading={PLATFORM_WORDS.common.loading[locale]}
      unavailable={PLATFORM_WORDS.common.unavailable[locale]}
      fallback={<FeedBoardFallback locale={locale} />}
    >
      <FeedBoard
        locale={locale}
        perform={screen.perform}
        feed={feed}
        clients={readFeedClientNames(screen, feed)}
        timer={timer}
        mayTime={mayTime}
        filter={filter}
        jobHref={`/${locale}/job/`}
        {...(staffMemberId ? { staffMemberId } : {})}
      />
    </PlatformSection>
  );
}
