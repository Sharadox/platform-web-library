import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A note as the lists show it: its text, when it was written and who wrote it (`job-note-list`, `task-note-list`). */
export interface NoteEntry {
  id: string;
  text: string;
  /** When it was written (a date, or its ISO text as an answer's JSON carries it). */
  createdAt: Date | string;
  /** Who wrote it (the staff member's name, else the Account's Name); null when a system job did. */
  author: string | null;
}

export interface NoteListProperties {
  locale: PlatformLocale;
  notes: readonly NoteEntry[];
  /** A note being saved, shown last with a loader. */
  saving?: string | null;
  /** Its name for readers ("Notes"); none: a plain list. */
  label?: string;
  className?: string;
}
