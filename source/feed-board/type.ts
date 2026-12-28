import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { FeedNotes } from "@sharadox/platform-web-library/feed-note-read/type";
import type { FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface FeedBoardProperties {
  locale: PlatformLocale;
  /** The site's server action (`screen.perform`). */
  perform: PlatformPerform;
  /** The person's feed and its names (`feed-read`), on its way. */
  feed: Promise<PlatformFeed>;
  /** The feed's clients' names by Party id (`readFeedClientNames`), on their way; a client left out has no chip. */
  clients: Promise<Readonly<Record<string, string>>>;
  /** Every work type's id (`work-type-list`), on its way; named by the feed's `names.workTypes`. */
  workTypes: Promise<readonly string[]>;
  /** The people tasks may be assigned to: each Account's name by id (`staff-list`), on their way. */
  people: Promise<Readonly<Record<string, string>>>;
  /** The person's running time entry (`time-entry-running-read`), so Start Timer hides while one runs. */
  timer: Promise<TimeEntry | null>;
  /** Whether the person may record time (`time-entry:create`, or their own as `assigned-task:write`). */
  mayTime: Promise<boolean>;
  /** Whether the person may put a task first (`priority:write`); without it, Put First is refused at once. */
  mayPutFirst: Promise<boolean>;
  /**
   * Whether the person may add a note to a task (`task:write`, or their own as `assigned-task:write`): More's Add Note,
   * through `task-update`; without it, none.
   */
  mayNote?: Promise<boolean>;
  /**
   * Each task's materials by task id (`readFeedMaterials`), on their way: drawn under each task once they come in;
   * without it, none.
   */
  materials?: Promise<FeedMaterials>;
  /**
   * Each task's notes with their authors by task id (`readFeedNotes`), on their way: drawn under each task (after its
   * materials) once they come in; without it, none.
   */
  notes?: Promise<FeedNotes>;
  /** The person's staff member, whose timer Start Timer starts; without it, no Start Timer. */
  staffMemberId?: string;
  /** The filter the page's address holds (`readFeedFilter`). */
  filter: FeedFilterValue;
  /** Where a job's page is: its id is added after (`/en/job/`). */
  jobHref?: string;
  /** A home's board: the person's own tasks (no Assigned to Others) without the filters; the full feed unless told. */
  compact?: boolean;
}
