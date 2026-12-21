"use client";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, use, useEffect, useMemo, useRef, useState } from "react";
import { DateRange } from "@sharadox/interface-web-library/date-range";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { FilterBar } from "@sharadox/interface-web-library/filter-bar";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { FeedView } from "@sharadox/work-web-library/feed-view";
import { localeTag, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { applyFeedFilter } from "@sharadox/platform-web-library/feed-filter-apply";
import { writeFeedFilter } from "@sharadox/platform-web-library/feed-filter-write";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { announceTimer } from "@sharadox/platform-web-library/timer-announce";
import styles from "./index.module.scss";
import type { FilterChip } from "@sharadox/interface-web-library/filter-bar/type";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { Feed } from "@sharadox/work-web-library/feed-order/type";
import type { FeedBoardProperties } from "@sharadox/platform-web-library/feed-board/type";
import type { FeedFilterValue, FeedPerson, FeedPriority } from "@sharadox/platform-web-library/feed-filter/type";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The feed's sections as the work library names them, and the ids the area's side menu glides to. */
const SECTION_IDS = [
  ["now", "now"],
  ["next", "next"],
  ["onHold", "on-hold"],
  ["assignedToOthers", "assigned-to-others"],
] as const;

/** A value already there, which `use` reads without suspending (React reads a thenable's `status` and `value`). */
function settled<Value>(value: Value): Promise<Value> {
  return Object.assign(Promise.resolve(value), { status: "fulfilled", value });
}

/** Never there: the feed's own skeleton. */
const PENDING: Promise<never> = new Promise(() => {});
const NOTHING = async (): Promise<ScreenAnswer> => null;

/** The date range's words. */
const rangeWords = (locale: PlatformLocale) => ({
  chooseDates: FEED_WORDS.filter.chooseDates[locale],
  start: FEED_WORDS.filter.start[locale],
  end: FEED_WORDS.filter.end[locale],
  previousMonth: FEED_WORDS.filter.previousMonth[locale],
  nextMonth: FEED_WORDS.filter.nextMonth[locale],
});

/** The filter bar's words. */
const barWords = (locale: PlatformLocale) => ({
  search: FEED_WORDS.filter.search[locale],
  searchClear: FEED_WORDS.filter.searchClear[locale],
  filters: FEED_WORDS.filter.title[locale],
  filtersClear: FEED_WORDS.filter.clear[locale],
});

const PRIORITIES: readonly FeedPriority[] = ["urgent", "higher", "lower"];
/** The priority and person chips' words. */
const CHIP_WORDS: Record<FeedPriority | FeedPerson, PlatformText> = {
  urgent: WORK_WORDS.feed.urgent,
  higher: FEED_WORDS.filter.higher,
  lower: FEED_WORDS.filter.lower,
  mine: FEED_WORDS.filter.mine,
  others: WORK_WORDS.feed.assignedToOthers,
};
const PEOPLE: readonly FeedPerson[] = ["mine", "others"];

/** The chips a filter has on. */
function chipsOf(filter: FeedFilterValue): string[] {
  return [
    ...filter.workTypeIds.map((id) => `work-type:${id}`),
    ...filter.jobIds.map((id) => `job:${id}`),
    ...filter.clientIds.map((id) => `client:${id}`),
    ...filter.priorities.map((priority) => `priority:${priority}`),
    ...(filter.person ? [`person:${filter.person}`] : []),
  ];
}

/** The filter the chips on make, one person at a time (the one just turned on). */
function filterOf(chips: readonly string[], before: FeedFilterValue): FeedFilterValue {
  const of = (kind: string) =>
    chips.filter((chip) => chip.startsWith(`${kind}:`)).map((chip) => chip.slice(kind.length + 1));
  const people = of("person") as FeedPerson[];
  return {
    workTypeIds: of("work-type"),
    jobIds: of("job"),
    clientIds: of("client"),
    deadline: before.deadline,
    priorities: of("priority") as FeedPriority[],
    person: people.find((person) => person !== before.person) ?? people[0] ?? null,
  };
}

/** Whether any filter is on. */
const filtering = (filter: FeedFilterValue) => writeFeedFilter(filter) !== "";

/** Gives the work library's feed sections the ids the side menu glides to, as they show. */
function useSectionIds(locale: PlatformLocale) {
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = board.current!;
    const ids = new Map<string, string>(SECTION_IDS.map(([key, id]) => [WORK_WORDS.feed[key][locale], id]));
    const name = () => {
      // Setting an id changes no child, so it never calls this again.
      for (const heading of element.querySelectorAll("section > h2")) {
        const id = ids.get(heading.textContent!);
        if (id) heading.parentElement!.id = id;
      }
    };
    name();
    const observer = new MutationObserver(name);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [locale]);
  return board;
}

/**
 * The person's feed with its filters, in the browser: one filter bar (work types, the jobs and named clients in the
 * feed, Urgent, Higher and Lower Priority, For Me or Assigned to Others) and the deadline's date range, narrowing at
 * once and kept in the address (`router.replace`, so the page reads the feed again with them); then the work
 * library's `FeedView` with every change through the registry by name (`task-start`, `task-finish`, `task-hold`,
 * `task-resume`, `task-first-put`, `time-entry-start`), the page's data read again once each is done. Its sections
 * are the side menu's Now, Next, On Hold and Assigned to Others.
 *
 * @example
 * <FeedBoard locale="en" perform={perform} feed={feed} clients={clients} timer={timer} mayTime={mayTime} filter={filter} />
 */
export function FeedBoard({
  locale,
  perform,
  feed,
  clients,
  timer,
  mayTime,
  staffMemberId,
  filter: given,
  jobHref,
}: FeedBoardProperties) {
  const answer = use(feed);
  const clientNames = use(clients);
  const timing = use(mayTime);
  const router = useRouter();
  const path = usePathname();
  const board = useSectionIds(locale);
  const [filter, setFilter] = useState(given);
  const [read, setRead] = useState(given);
  // The address changed (a shared link, Back): its filter replaces the one shown.
  if (read !== given) {
    setRead(given);
    setFilter(given);
  }
  const shown = useMemo(() => applyFeedFilter(answer.feed, filter), [answer, filter]);
  const shownFeed = useMemo(() => settled<Feed>(shown), [shown]);

  const change = (next: FeedFilterValue) =>
    startTransition(() => {
      setFilter(next);
      const query = writeFeedFilter(next);
      router.replace(query ? `${path}?${query}` : path, { scroll: false });
    });

  const entries = Object.values(answer.feed).flat();
  const chips: FilterChip[] = [
    ...Object.entries(answer.names.taskTypes)
      .sort(([, first], [, second]) => first.localeCompare(second, localeTag(locale)))
      .map(([id, label]) => ({ value: `work-type:${id}`, label })),
    ...[...new Map(entries.map(({ task }) => [task.jobId, task.jobNumber]))]
      .sort(([, first], [, second]) => first.localeCompare(second))
      .map(([id, label]) => ({ value: `job:${id}`, label })),
    ...[...new Set(entries.map(({ task }) => task.clientId))]
      .flatMap((id) => (clientNames[id] ? [{ value: `client:${id}`, label: clientNames[id] }] : []))
      .sort((first, second) => first.label.localeCompare(second.label, localeTag(locale))),
    ...PRIORITIES.map((priority) => ({ value: `priority:${priority}`, label: CHIP_WORDS[priority][locale] })),
    ...PEOPLE.map((person) => ({ value: `person:${person}`, label: CHIP_WORDS[person][locale] })),
  ];

  /** A change through the registry, as the work library's screens take its answer; the page's data read again once done. */
  const run = async (name: string, input: object): Promise<ScreenAnswer> => {
    const done = await toScreenAnswer(perform(name, input));
    if (done === null) router.refresh();
    return done;
  };
  const startTimer = async (taskId: string): Promise<ScreenAnswer> => {
    const task = entries.find((entry) => entry.task.id === taskId)?.task;
    announceTimer({
      staffMemberId: staffMemberId!,
      taskId,
      jobId: task?.jobId ?? "",
      startedAt: new Date(),
      task: task ? (answer.names.taskTypes[task.taskTypeId] ?? null) : null,
      item: (task?.itemId && answer.names.items[task.itemId]) || null,
      job: task?.jobNumber ?? null,
    });
    const done = await run("time-entry-start", { taskId, staffMemberId });
    if (done !== null) announceTimer(null);
    return done;
  };
  const empty = Object.values(shown).every((section: unknown[]) => section.length === 0);

  return (
    <div ref={board} className={styles.board}>
      <div className={styles.filters}>
        <FilterBar
          words={barWords(locale)}
          chips={chips}
          selected={chipsOf(filter)}
          onSelectedChange={(selected) => change(filterOf(selected, filter))}
        />
        <DateRange
          className={styles.range}
          label={FEED_WORDS.filter.deadline[locale]}
          words={rangeWords(locale)}
          locale={localeTag(locale)}
          value={filter.deadline}
          onChange={(deadline) => change({ ...filter, deadline })}
        />
      </div>
      {empty && filtering(filter) ? (
        <EmptyState
          title={FEED_WORDS.filter.nothing[locale]}
          description={FEED_WORDS.filter.nothingText[locale]}
          headingLevel={2}
        />
      ) : (
        <FeedView
          locale={locale}
          feed={shownFeed}
          names={answer.names}
          timer={timer}
          {...(jobHref ? { jobHref } : {})}
          onStart={(taskId) => run("task-start", { taskId })}
          onFinish={(taskId) => run("task-finish", { taskId })}
          onHold={(taskId, reason) => run("task-hold", { taskId, reason })}
          onResume={(taskId) => run("task-resume", { taskId })}
          onPutFirst={(taskId) => run("task-first-put", { taskId })}
          {...(staffMemberId && timing ? { onTimerStart: startTimer } : {})}
        />
      )}
    </div>
  );
}

/**
 * The feed while it is on its way: its filters, accepting nothing, and the work library's feed skeleton (the
 * section's fallback).
 *
 * @example
 * <PlatformSection id="feed" fallback={<FeedBoardFallback locale="en" />} …><FeedBoard … /></PlatformSection>
 */
export function FeedBoardFallback({ locale }: { locale: PlatformLocale }) {
  return (
    <div className={styles.board}>
      <fieldset disabled className={styles.filters}>
        <Skeleton label={FEED_WORDS.filter.title[locale]} lines={1} />
        <DateRange
          className={styles.range}
          label={FEED_WORDS.filter.deadline[locale]}
          words={rangeWords(locale)}
          locale={localeTag(locale)}
          disabled
        />
      </fieldset>
      <FeedView
        locale={locale}
        feed={PENDING}
        names={{ taskTypes: {}, items: {} }}
        onStart={NOTHING}
        onFinish={NOTHING}
        onHold={NOTHING}
        onResume={NOTHING}
        onPutFirst={NOTHING}
      />
    </div>
  );
}
