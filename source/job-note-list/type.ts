import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { NoteEntry } from "@sharadox/platform-web-library/note-list/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobNoteListProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The job (`job-read`), with its notes. */
  job: Promise<Job>;
  /** The job's notes with their authors (`job-note-list`); without them, or when refused, the job's own, unsigned. */
  notes?: Promise<readonly NoteEntry[] | null>;
  /** Whether the account may add a note (`job:write`, or the workshop's `assigned-task:write` on an open job). */
  mayAdd: Promise<boolean>;
}
