import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { ScanResult } from "@sharadox/platform-web-library/scan-result";
import { readScanTarget } from "@sharadox/platform-web-library/scan-target-read";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/**
 * What a scanned or typed code opens, `/<locale>/s/<code>` (where a label's address leads), made for the phone
 * first: a scanned item with the person's open tasks of it, to start and finish there, and all its tasks in order;
 * a scanned storage location opens the location's page; a code naming nothing leads back to the scanner. It reads
 * `item-label-read` and `storage-location-read` (`readScanTarget`), then for an item `feed-read` of its job and
 * `task-list` of the item, and whether the person may work on tasks; it does `task-start` and `task-finish`. On the
 * server, awaiting nothing (a route wanting a 307 for a location awaits `readScanTarget` itself).
 *
 * @example
 * // src/app/[locale]/(platform)/s/[code]/page.tsx
 * export default async function Page({ params }) {
 *   const { code } = await params;
 *   return <ScanResultPage screen={await readScreen(params)} code={code} />;
 * }
 */
export function ScanResultPage({ screen, code }: { screen: PlatformScreen; code: string }) {
  const { locale } = screen;
  const target = readScanTarget(screen, code);
  const feed = target.then((found) =>
    found.kind === "item"
      ? readReached<PlatformFeed | null>(
          screen,
          "feed-read",
          { filter: { jobIds: [found.item.jobId] }, locale },
          null,
        ).catch(() => null)
      : null,
  );
  const tasks = target.then((found) =>
    found.kind === "item"
      ? readReached<{ items: TaskSummary[] }>(screen, "task-list", { itemId: found.item.id }, { items: [] })
          .then(({ items }) => items)
          .catch(() => [])
      : [],
  );
  const mayWork = Promise.all([screen.may("task", "write"), screen.may("assigned-task", "write")]).then((ways) =>
    ways.some(Boolean),
  );
  return (
    <PlatformSection
      id="scanned"
      title={FEED_WORDS.section.scanned[locale]}
      description={null}
      hideTitle
      loading={PLATFORM_WORDS.common.loading[locale]}
      unavailable={PLATFORM_WORDS.common.unavailable[locale]}
    >
      <ScanResult
        locale={locale}
        perform={screen.perform}
        words={screen.words}
        target={target}
        feed={feed}
        tasks={tasks}
        mayWork={mayWork}
      />
    </PlatformSection>
  );
}
