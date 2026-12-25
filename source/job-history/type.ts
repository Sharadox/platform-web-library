import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One thing that happened to a job (`job-history-read`). */
export interface JobHistoryEntry {
  /** What happened, as `job-history-read` names it (`quotation-sent`). */
  event: string;
  subjectId: string;
  at: Date;
  /** The Application Account that did it; null: the system. */
  by: string | null;
  /** Who did it, by name (the staff member's, else the Account's); null: the system. */
  byName: string | null;
}

export interface JobHistoryProperties {
  locale: PlatformLocale;
  /** What happened, newest first, on its way. */
  entries: Promise<readonly JobHistoryEntry[]>;
  /** The company's time zone, for each moment. */
  timeZone: string;
}
