"use client";
import { use } from "react";
import { DataTable } from "@sharadox/interface-web-library/data-table";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { localeTag } from "@sharadox/work-web-library/work-words";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { useTableSort } from "@sharadox/platform-web-library/table-sort";
import type { DataTableColumn } from "@sharadox/interface-web-library/data-table/type";
import styles from "./index.module.scss";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { JobTimeSectionProperties } from "@sharadox/platform-web-library/job-time-section/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Minutes as hours and minutes, the locale's way ("3h 30m").
 *
 * @example
 * writeMinutes(210, "en"); // "3h 30m"
 */
export function writeMinutes(minutes: number, locale: PlatformLocale): string {
  const tag = localeTag(locale);
  const unit = (value: number, name: "hour" | "minute") =>
    new Intl.NumberFormat(tag, { style: "unit", unit: name, unitDisplay: "narrow" }).format(value);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return unit(rest, "minute");
  return rest === 0 ? unit(hours, "hour") : `${unit(hours, "hour")} ${unit(rest, "minute")}`;
}

/**
 * The time spent on a job: each entry's person, task, start (on the company's clock, `timeZone`) and length (Running while its timer runs, Typed when
 * written afterwards), sortable, and the total.
 *
 * @example
 * <JobTimeSection locale="en" timeZone="Europe/Lisbon" entries={entries} tasks={tasks} taskTypes={names} />
 */
export function JobTimeSection({ locale, timeZone, entries, tasks, taskTypes }: JobTimeSectionProperties) {
  const rows = use(entries);
  const all = use(tasks);
  const names = use(taskTypes);
  const taskName = (entry: TimeEntry) => {
    const task = all.find((one) => one.id === entry.taskId);
    return (task && names[task.taskTypeId]) ?? say(JOB_WORDS.time.task, locale);
  };
  // On the company's clock: the server and the browser write the same (else hydration fails).
  const started = new Intl.DateTimeFormat(localeTag(locale), { dateStyle: "medium", timeStyle: "short", timeZone });
  const total = rows.reduce((sum, entry) => sum + entry.minutes, 0);
  const columns: DataTableColumn<TimeEntry>[] = [
    { key: "person", label: say(JOB_WORDS.time.person, locale), cell: (entry) => entry.staffMemberName },
    { key: "task", label: say(JOB_WORDS.time.task, locale), cell: taskName },
    {
      key: "started",
      label: say(JOB_WORDS.time.started, locale),
      cell: (entry) => started.format(new Date(entry.startedAt)),
      sortable: true,
      compare: (first, second) => new Date(first.startedAt).getTime() - new Date(second.startedAt).getTime(),
    },
    {
      key: "duration",
      label: say(JOB_WORDS.time.duration, locale),
      align: "end",
      sortable: true,
      compare: (first, second) => first.minutes - second.minutes,
      cell: (entry) => (
        <span className={styles.duration}>
          {entry.running && <StatusBadge tone="accent">{say(JOB_WORDS.time.running, locale)}</StatusBadge>}
          {entry.manual && <StatusBadge>{say(JOB_WORDS.time.typed, locale)}</StatusBadge>}
          {writeMinutes(entry.minutes, locale)}
        </span>
      ),
    },
  ];
  const order = useTableSort(rows, columns, { key: "started", direction: "ascending" });
  return (
    <div className={styles.section}>
      <DataTable
        caption={say(JOB_WORDS.time.caption, locale)}
        identify={(entry) => entry.id}
        primary="person"
        words={{
          actions: say(JOB_WORDS.list.actions, locale),
          loading: say(JOB_WORDS.list.loading, locale),
          sortBy: say(JOB_WORDS.list.sortBy, locale),
          ascending: say(JOB_WORDS.list.ascending, locale),
          descending: say(JOB_WORDS.list.descending, locale),
        }}
        columns={columns}
        rows={order.rows}
        sort={order.sort}
        onSortChange={order.onSortChange}
        empty={
          <EmptyState
            compact
            icon="clock"
            title={say(JOB_WORDS.time.none, locale)}
            description={say(JOB_WORDS.time.noneText, locale)}
          />
        }
      />
      {rows.length > 0 && (
        <p className={styles.total}>
          {say(JOB_WORDS.time.total, locale)} <strong>{writeMinutes(total, locale)}</strong>
        </p>
      )}
    </div>
  );
}
