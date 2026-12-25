"use client";
import { usePathname, useRouter } from "next/navigation";
import { usePageRefresh } from "@sharadox/platform-web-library/page-refresh";
import { Suspense, use, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { DateRange } from "@sharadox/interface-web-library/date-range";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { FilterBar } from "@sharadox/interface-web-library/filter-bar";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { FeedView } from "@sharadox/work-web-library/feed-view";
import { localeTag, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { MaterialLocation } from "@sharadox/platform-web-library/material-location";
import { NoteList } from "@sharadox/platform-web-library/note-list";
import { applyFeedFilter } from "@sharadox/platform-web-library/feed-filter-apply";
import { writeFeedFilter } from "@sharadox/platform-web-library/feed-filter-write";
import { FEED_WORDS, fillText } from "@sharadox/platform-web-library/feed-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { announceTimer } from "@sharadox/platform-web-library/timer-announce";
import { classNames } from "@sharadox/web-library/class-name";
import styles from "./index.module.scss";
import type { FilterChip } from "@sharadox/interface-web-library/filter-bar/type";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { Feed } from "@sharadox/work-web-library/feed-order/type";
import type { FeedBoardProperties } from "@sharadox/platform-web-library/feed-board/type";
import type { FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type { FeedNotes } from "@sharadox/platform-web-library/feed-note-read/type";
import type { FeedTask } from "@sharadox/work-web-library/feed-order/type";
import type { FeedFilterValue, FeedPriority } from "@sharadox/platform-web-library/feed-filter/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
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

const NOTHING = async (): Promise<ScreenAnswer> => null;

/** No way to add notes, already settled. */
const NO_NOTE = settled(false);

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

const PRIORITIES: readonly FeedPriority[] = ["higher", "lower"];
/** The urgency and priority chips' words. */
const CHIP_WORDS: Record<"urgent" | FeedPriority, PlatformText> = {
  urgent: WORK_WORDS.feed.urgent,
  higher: FEED_WORDS.filter.higher,
  lower: FEED_WORDS.filter.lower,
};
const EVERY = "every-work-type";

/** The chips a filter has on, besides the work types. */
function chipsOf(filter: FeedFilterValue): string[] {
  return [
    ...filter.taskTypeIds.map((id) => `task-type:${id}`),
    ...filter.jobIds.map((id) => `job:${id}`),
    ...filter.clientIds.map((id) => `client:${id}`),
    ...filter.assigneeIds.map((id) => `person:${id}`),
    ...(filter.urgent ? ["priority:urgent"] : []),
    ...(filter.priority ? [`priority:${filter.priority}`] : []),
  ];
}

/** The filter the chips on make (besides the work types), one priority at a time (the one just turned on). */
function filterOf(chips: readonly string[], before: FeedFilterValue): FeedFilterValue {
  const of = (kind: string) =>
    chips.filter((chip) => chip.startsWith(`${kind}:`)).map((chip) => chip.slice(kind.length + 1));
  const priorities = of("priority");
  const ranked = priorities.filter((priority) => priority !== "urgent") as FeedPriority[];
  return {
    ...before,
    taskTypeIds: of("task-type"),
    jobIds: of("job"),
    clientIds: of("client"),
    assigneeIds: of("person"),
    urgent: priorities.includes("urgent"),
    priority: ranked.find((priority) => priority !== before.priority) ?? ranked[0] ?? null,
  };
}

/** The work types the chips on make: every one when just turned on, else the chosen ones. */
function workTypesOf(chips: readonly string[], before: FeedFilterValue): FeedFilterValue {
  const everyWorkType = chips.includes(EVERY) && !before.everyWorkType;
  return {
    ...before,
    everyWorkType,
    workTypeIds: everyWorkType ? [] : chips.filter((chip) => chip !== EVERY),
  };
}

/** Labels by value, sorted by label in the locale. */
const sortedChips = (labels: Readonly<Record<string, string>>, locale: PlatformLocale): FilterChip[] =>
  Object.entries(labels)
    .sort(([, first], [, second]) => first.localeCompare(second, localeTag(locale)))
    .map(([value, label]) => ({ value, label }));

/** Whether any filter is on. */
const filtering = (filter: FeedFilterValue) => writeFeedFilter(filter) !== "";

/** Which work types the feed shows, as `feed-read` answered: the person's own, the chosen ones or every one. */
function workTypeLine(answered: PlatformFeed, asked: FeedFilterValue, locale: PlatformLocale): string | null {
  if (answered.workTypeIds === undefined) return null;
  if (answered.workTypeIds === null) return FEED_WORDS.filter.showingEvery[locale];
  const names = answered.workTypeIds
    .flatMap((id) => answered.names.workTypes?.[id] ?? [])
    .sort((first, second) => first.localeCompare(second, localeTag(locale)))
    .join(", ");
  const words = asked.workTypeIds.length > 0 ? FEED_WORDS.filter.showingChosen : FEED_WORDS.filter.showingOwn;
  return fillText(words, locale, { names });
}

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

/** No materials or notes read: none drawn. */
const NOTHING_READ = Promise.resolve({});

/** A task's notes with their authors, once they come in (nothing meanwhile, nor for a task without any). */
function TaskNotes({ locale, notes, taskId }: { locale: PlatformLocale; notes: Promise<FeedNotes>; taskId: string }) {
  const list = use(notes)[taskId] ?? [];
  if (list.length === 0) return null;
  return <NoteList locale={locale} label={FEED_WORDS.task.notes[locale]} notes={list} className={styles.notes} />;
}

/** A task's materials, once they come in (nothing meanwhile, nor for a task without any). */
function TaskMaterials({
  locale,
  materials,
  taskId,
}: {
  locale: PlatformLocale;
  materials: Promise<FeedMaterials>;
  taskId: string;
}) {
  const list = use(materials)[taskId] ?? [];
  if (list.length === 0) return null;
  return (
    <div role="group" aria-label={FEED_WORDS.task.materials[locale]} className={styles.materials}>
      {list.map((material, index) => (
        <MaterialLocation key={`${material.name}-${index}`} locale={locale} {...material} />
      ))}
    </div>
  );
}

/**
 * The person's feed with its filters, in the browser: the work types (by default the person's own, chosen ones or
 * Every Work Type, and a line saying which the feed shows; the ones shown are the chips on, filled, `aria-pressed`), then one filter bar (task types, the jobs and named
 * clients seen in the feed, people, Urgent, Higher and Lower Priority) and the deadline's date range, kept in the
 * address (`router.replace`, so the page reads `feed-read` again with them; the feed shows busy meanwhile); the
 * deadline and Lower Priority, which the operation lacks, narrow here at once. Then the work library's `FeedView`
 * with every change through the registry by name (`task-start`, `task-finish`, `task-hold`, `task-resume`,
 * `task-first-put`, `time-entry-start`, and `task-update` for More's Add Note with `mayNote`), the page's data read again once each is done (its answer, so its loader and notification, once that is drawn: `usePageRefresh`), and each task's materials
 * and notes with their authors under it (`materials`, `notes`, as they come in). Its sections are the side
 * menu's Now, Next, On Hold and Assigned to Others. Never a Role filter.
 *
 * @example
 * <FeedBoard locale="en" perform={perform} feed={feed} clients={clients} workTypes={workTypes} people={people} timer={timer} mayTime={mayTime} mayPutFirst={mayPutFirst} filter={filter} />
 */
export function FeedBoard({
  locale,
  perform,
  feed,
  clients,
  workTypes,
  people,
  timer,
  mayTime,
  mayPutFirst,
  mayNote,
  staffMemberId,
  materials,
  notes,
  filter: given,
  jobHref,
  compact = false,
}: FeedBoardProperties) {
  const answer = use(feed);
  const clientNames = use(clients);
  const workTypeIds = use(workTypes);
  const peopleNames = use(people);
  const timing = use(mayTime);
  const ordering = use(mayPutFirst);
  const noting = use(mayNote ?? NO_NOTE);
  const router = useRouter();
  const refresh = usePageRefresh();
  const path = usePathname();
  const board = useSectionIds(locale);
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState(given);
  const [read, setRead] = useState(given);
  // The address changed (a shared link, Back): its filter replaces the one shown.
  if (read !== given) {
    setRead(given);
    setFilter(given);
  }
  const shown = useMemo(() => {
    const filtered = applyFeedFilter(answer.feed, filter);
    // Compact (a home): the person's own tasks only.
    return compact ? { ...filtered, assignedToOthers: [] } : filtered;
  }, [answer, filter, compact]);
  const shownFeed = useMemo(() => settled<Feed>(shown), [shown]);

  const change = (next: FeedFilterValue) =>
    startTransition(() => {
      setFilter(next);
      const query = writeFeedFilter(next);
      router.replace(query ? `${path}?${query}` : path, { scroll: false });
    });

  const entries = Object.values(answer.feed).flat();
  // The jobs and clients seen so far stay chips: feed-read narrows to the chosen ones, and more may be added.
  const [seen, setSeen] = useState<Readonly<Record<string, string>>>({});
  const found: Record<string, string> = {
    ...Object.fromEntries(entries.map(({ task }) => [`job:${task.jobId}`, task.jobNumber])),
    ...Object.fromEntries(
      entries.flatMap(({ task }) =>
        clientNames[task.clientId] ? [[`client:${task.clientId}`, clientNames[task.clientId]!]] : [],
      ),
    ),
  };
  if (Object.keys(found).some((value) => !(value in seen))) setSeen({ ...seen, ...found });
  const known = { ...seen, ...found };
  const kind = (prefix: string) =>
    Object.fromEntries(Object.entries(known).filter(([value]) => value.startsWith(prefix)));
  const workTypeNames = answer.names.workTypes ?? {};
  const workTypeChips: FilterChip[] = [
    { value: EVERY, label: FEED_WORDS.filter.everyWorkType[locale] },
    ...sortedChips(
      Object.fromEntries(
        [...new Set([...workTypeIds, ...Object.keys(workTypeNames)])].map((id) => [id, workTypeNames[id] ?? id]),
      ),
      locale,
    ),
  ];
  const prefixed = (prefix: string, labels: Readonly<Record<string, string>>) =>
    Object.fromEntries(Object.entries(labels).map(([id, label]) => [`${prefix}${id}`, label]));
  const chips: FilterChip[] = [
    ...sortedChips(prefixed("task-type:", answer.names.taskTypes), locale),
    ...Object.entries(kind("job:"))
      .sort(([, first], [, second]) => first.localeCompare(second))
      .map(([value, label]) => ({ value, label })),
    ...sortedChips(kind("client:"), locale),
    ...sortedChips(prefixed("person:", peopleNames), locale),
    ...(["urgent", ...PRIORITIES] as const).map((priority) => ({
      value: `priority:${priority}`,
      label: CHIP_WORDS[priority][locale],
    })),
  ];
  const line = workTypeLine(answer, given, locale);
  // The work types shown are the chips on: the chosen ones, Every Work Type, or by default those feed-read answered
  // (the person's own, or every one), never none while the line names them. Clear shows only for a choice.
  const chosen = filter.everyWorkType || filter.workTypeIds.length > 0;
  const workTypesOn = filter.everyWorkType
    ? [EVERY]
    : chosen
      ? filter.workTypeIds
      : answer.workTypeIds === null
        ? [EVERY]
        : (answer.workTypeIds ?? []);

  /**
   * A change through the registry, as the work library's screens take its answer; the page's data read again once
   * done, and the answer (so the loader's end and the notification) only once it is drawn.
   */
  const run = async (name: string, input: object): Promise<ScreenAnswer> => {
    const done = await toScreenAnswer(perform(name, input));
    if (done === null) await refresh();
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
  // How many of the rarer filters are on: More Filters says so, and starts open then.
  const moreOn = chipsOf(filter).length + (filter.deadline.start || filter.deadline.end ? 1 : 0);

  return (
    <div ref={board} className={styles.board}>
      {!compact && (
        <div className={styles.filters}>
          <FilterBar
            words={{
              ...barWords(locale),
              filters: FEED_WORDS.filter.workTypes[locale],
              filtersClear: FEED_WORDS.filter.ownWorkTypes[locale],
            }}
            chips={workTypeChips}
            selected={workTypesOn}
            clearable={chosen}
            onSelectedChange={(selected) =>
              change(workTypesOf(selected, { ...filter, everyWorkType: workTypesOn.includes(EVERY) }))
            }
          />
          {line ? <p className={styles.line}>{line}</p> : null}
          {/* A native disclosure (plain HTML on purpose: keyboard, screen readers and find-in-page work unaided). */}
          <details className={styles.more} open={moreOn > 0 || undefined}>
            <summary className={styles.moreSummary}>
              {moreOn > 0 ? `${FEED_WORDS.filter.more[locale]} · ${moreOn}` : FEED_WORDS.filter.more[locale]}
            </summary>
            <div className={styles.moreBody}>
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
          </details>
        </div>
      )}
      <div className={classNames(styles.feed, pending && styles.pending)} aria-busy={pending}>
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
            {...(materials || notes
              ? {
                  renderMaterials: (task: FeedTask) => (
                    <Suspense fallback={null}>
                      <TaskMaterials locale={locale} materials={materials ?? NOTHING_READ} taskId={task.id} />
                      <TaskNotes locale={locale} notes={notes ?? NOTHING_READ} taskId={task.id} />
                    </Suspense>
                  ),
                }
              : {})}
            onStart={(taskId) => run("task-start", { taskId })}
            onFinish={(taskId) => run("task-finish", { taskId })}
            onHold={(taskId, reason) => run("task-hold", { taskId, reason })}
            onResume={(taskId) => run("task-resume", { taskId })}
            {...(ordering ? { onPutFirst: (taskId: string) => run("task-first-put", { taskId }) } : {})}
            {...(noting ? { onNoteAdd: (taskId: string, note: string) => run("task-update", { taskId, note }) } : {})}
            {...(staffMemberId && timing ? { onTimerStart: startTimer } : {})}
          />
        )}
      </div>
    </div>
  );
}

/** Each `feed-read`'s feed, one promise per answer: a browser's `use` never settles a promise made anew at each render. */
const FEEDS = new WeakMap<Promise<PlatformFeed>, Promise<Feed>>();

/**
 * The feed of a `feed-read` answer, the same promise every time it is asked for.
 *
 * @example
 * feedOf(feed) === feedOf(feed); // true
 */
function feedOf(answer: Promise<PlatformFeed>) {
  const known = FEEDS.get(answer);
  if (known) return known;
  // `Promise.resolve` first: the answer comes from the server as React's thenable, whose `then` answers nothing.
  const feed = Promise.resolve(answer).then((read) => read.feed);
  FEEDS.set(answer, feed);
  return feed;
}

/**
 * The feed while it is on its way: its filters and its cards, accepting nothing, the work library's feed skeleton
 * until the feed is in (the section's fallback). It waits on the page's own `feed-read`, never on a promise that
 * doesn't settle, which would keep the server's HTML stream open forever.
 *
 * @example
 * <PlatformSection id="feed" fallback={<FeedBoardFallback locale="en" feed={feed} />} …><FeedBoard … /></PlatformSection>
 */
export function FeedBoardFallback({ locale, feed }: { locale: PlatformLocale; feed: Promise<PlatformFeed> }) {
  return (
    <div className={styles.board}>
      <fieldset disabled className={styles.filters}>
        <Skeleton label={FEED_WORDS.filter.workTypes[locale]} lines={1} />
        <Skeleton label={FEED_WORDS.filter.title[locale]} lines={1} />
        <DateRange
          className={styles.range}
          label={FEED_WORDS.filter.deadline[locale]}
          words={rangeWords(locale)}
          locale={localeTag(locale)}
          disabled
        />
      </fieldset>
      <fieldset disabled className={styles.filters}>
        <FeedView
          locale={locale}
          feed={feedOf(feed)}
          names={{ taskTypes: {}, items: {} }}
          onStart={NOTHING}
          onFinish={NOTHING}
          onHold={NOTHING}
          onResume={NOTHING}
        />
      </fieldset>
    </div>
  );
}
