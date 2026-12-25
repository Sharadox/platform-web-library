"use client";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "@sharadox/interface-web-library/data-table";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { usePagedList } from "@sharadox/interface-web-library/paged-list";
import { say as sayWork, STATE_TONES, WORK_WORDS, writeDay } from "@sharadox/work-web-library/work-words";
import { useJobListFilter } from "@sharadox/platform-web-library/job-list-filter";
import { readJobStatesPage, readPartyNames, readThrough } from "@sharadox/platform-web-library/job-read";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { useTableSort } from "@sharadox/platform-web-library/table-sort";
import styles from "./index.module.scss";
import type { DataTableColumn, DataTableSort } from "@sharadox/interface-web-library/data-table/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { JobPage } from "@sharadox/platform-web-library/job-read/type";
import type {
  JobListSectionFallbackProperties,
  JobListSectionProperties,
} from "@sharadox/platform-web-library/job-list-section/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The most a search shows of each state and client. */
const SEARCH_LIMIT = 100;

/** A job's deadline as it sorts: jobs without one last. */
const deadlineKey = (job: JobSummary) => job.deadlineOn ?? "9999-12-31";

/** The table's columns: the number (its link), title, client, state (several states only), deadline, priority. */
function jobColumns(
  locale: PlatformLocale,
  showState: boolean,
  names: Readonly<Record<string, string>>,
): DataTableColumn<JobSummary>[] {
  return [
    { key: "number", label: say(JOB_WORDS.list.number, locale), cell: (job) => job.number, width: "120px" },
    { key: "title", label: say(JOB_WORDS.list.title, locale), cell: (job) => job.title, wrap: true },
    {
      key: "client",
      label: say(JOB_WORDS.list.client, locale),
      cell: (job) => names[job.clientPartyId] ?? "",
    },
    ...(showState
      ? [
          {
            key: "state",
            label: say(JOB_WORDS.list.state, locale),
            cell: (job: JobSummary) => (
              <StatusBadge tone={STATE_TONES.job[job.state]}>
                {sayWork(WORK_WORDS.jobState[job.state], locale)}
              </StatusBadge>
            ),
          },
        ]
      : []),
    {
      key: "deadline",
      label: say(JOB_WORDS.list.deadline, locale),
      cell: (job) => (job.deadlineOn ? writeDay(job.deadlineOn, locale) : ""),
      sortable: true,
      compare: (first, second) => deadlineKey(first).localeCompare(deadlineKey(second)),
    },
    {
      key: "priority",
      label: say(JOB_WORDS.list.priority, locale),
      cell: (job) => job.priority ?? "",
      align: "end",
      sortable: true,
      compare: (first, second) => (first.priority ?? 0) - (second.priority ?? 0),
    },
  ];
}

/** The table's words. */
const tableWords = (locale: PlatformLocale) => ({
  actions: say(JOB_WORDS.list.actions, locale),
  loading: say(JOB_WORDS.list.loading, locale),
  sortBy: say(JOB_WORDS.list.sortBy, locale),
  ascending: say(JOB_WORDS.list.ascending, locale),
  descending: say(JOB_WORDS.list.descending, locale),
});

/** The jobs' first order: by deadline, soonest first (none last). */
const FIRST_SORT: DataTableSort = { key: "deadline", direction: "ascending" };

/** A job's key in the table. */
const identifyJob = (job: JobSummary) => job.id;

/** One job's page. */
const jobHref = (locale: PlatformLocale) => (job: JobSummary) => `/${locale}/job/${job.id}`;

/**
 * A job list section's real table without its data, accepting nothing: skeleton rows under its headers.
 *
 * @example
 * <PlatformSection … fallback={<JobListSectionFallback locale="en" showState={false} />}>…</PlatformSection>
 */
export function JobListSectionFallback({ locale, showState }: JobListSectionFallbackProperties) {
  return (
    <DataTable
      caption={say(JOB_WORDS.list.jobs, locale)}
      columns={jobColumns(locale, showState, {})}
      rows={undefined}
      sort={FIRST_SORT}
      identify={identifyJob}
      words={tableWords(locale)}
      primary="number"
    />
  );
}

/**
 * The jobs of a section of the job list (one state, or several one after the other): a paged table (the next page as
 * its end nears), each job's number leading to its page, its client named, sorted by deadline or priority. While the
 * list's filter searches (`useJobListFilter`), it shows the jobs of its states whose number or title holds the words,
 * or whose client matches, up to 100 of each; the chips keep only jobs with a deadline or a priority.
 *
 * @example
 * <JobListSection locale="en" perform={perform} states={["draft"]} first={first} names={names} />
 */
export function JobListSection({ locale, perform, states, first, names: firstNames }: JobListSectionProperties) {
  const firstPage = use(first);
  const initialNames = use(firstNames);
  const filter = useJobListFilter();
  const read = useMemo(() => readThrough(perform), [perform]);
  const readPage = useCallback((cursor: string) => readJobStatesPage(read, states, cursor), [read, states]);
  const paged = usePagedList(firstPage, readPage, identifyJob);
  const searchKey = filter.search === "" ? "" : JSON.stringify([filter.search, filter.clientPartyIds]);
  // Each search's results by its key, so a late answer of an older search never replaces a newer one.
  const [found, setFound] = useState<Record<string, { rows: JobSummary[]; limited: boolean }>>({});
  useEffect(() => {
    if (searchKey === "" || found[searchKey]) return;
    const inputs = states.flatMap((state) => [
      { state, search: filter.search, limit: SEARCH_LIMIT },
      ...filter.clientPartyIds.map((clientPartyId) => ({ state, clientPartyId, limit: SEARCH_LIMIT })),
    ]);
    void Promise.all(
      inputs.map((input) => read<JobPage>("job-list", input).catch((): JobPage => ({ items: [], nextCursor: null }))),
    ).then((pages) => {
      const rows = new Map(pages.flatMap((page) => page.items).map((job) => [job.id, job]));
      const limited = pages.some((page) => page.nextCursor !== null);
      setFound((known) => ({ ...known, [searchKey]: { rows: [...rows.values()], limited } }));
    });
    // The key holds the search and its clients.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, states, searchKey]);
  const searching = searchKey !== "";
  const rows = searching ? found[searchKey]?.rows : paged.items;
  const [names, setNames] = useState<Record<string, string>>(initialNames);
  const asked = useRef(new Set(Object.keys(initialNames)));
  useEffect(() => {
    const missing = [...new Set((rows ?? []).map((job) => job.clientPartyId))].filter((id) => !asked.current.has(id));
    if (missing.length === 0) return;
    for (const id of missing) asked.current.add(id);
    readPartyNames(read, missing).then((more) => setNames((known) => ({ ...known, ...more })));
  }, [read, rows]);
  const shown = rows?.filter(
    (job) => (!filter.deadline || job.deadlineOn !== null) && (!filter.priority || job.priority !== null),
  );
  const filtered = searching || filter.deadline || filter.priority;
  const columns = jobColumns(locale, states.length > 1, names);
  const order = useTableSort(shown, columns, FIRST_SORT);
  return (
    <div className={styles.section}>
      <DataTable
        caption={say(JOB_WORDS.list.jobs, locale)}
        columns={columns}
        rows={order.rows}
        sort={order.sort}
        onSortChange={order.onSortChange}
        identify={identifyJob}
        words={tableWords(locale)}
        primary="number"
        rowHref={jobHref(locale)}
        density={filter.density}
        {...(searching ? {} : { loading: paged.loading, sentinel: paged.sentinel })}
        empty={
          <EmptyState
            compact
            icon={filtered ? "search" : "package"}
            title={say(filtered ? JOB_WORDS.list.noMatch : JOB_WORDS.list.empty, locale)}
            description={say(filtered ? JOB_WORDS.list.noMatchText : JOB_WORDS.list.emptyText, locale)}
          />
        }
      />
      {searching && found[searchKey]?.limited && <p className={styles.note}>{say(JOB_WORDS.list.firstOnly, locale)}</p>}
    </div>
  );
}
