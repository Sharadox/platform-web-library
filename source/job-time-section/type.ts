import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobTimeSectionProperties {
  locale: PlatformLocale;
  /** The company's time zone (`Europe/Lisbon`): each start is written on its clock, the server's and the browser's alike. */
  timeZone: string;
  /** The time logged on the job's tasks (`time-entry-list` by job). */
  entries: Promise<TimeEntry[]>;
  /** The job's tasks, to name each entry's task. */
  tasks: Promise<TaskSummary[]>;
  taskTypes: Promise<Readonly<Record<string, string>>>;
}
