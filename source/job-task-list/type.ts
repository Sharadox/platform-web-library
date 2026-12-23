import type { StockItemName } from "@sharadox/stock-web-library/arrival-form/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type { TaskNote } from "@sharadox/platform-web-library/feed-note-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobTaskListProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The job (Add Task adds a job task to it when there is no `itemId`). */
  jobId: Promise<string>;
  /** The item whose tasks it lists, and where Add Task adds; none: the job's own tasks. */
  itemId?: string;
  /** Every task of the job (`task-list` by job): the list takes the target's own, and names what they wait for. */
  tasks: Promise<TaskSummary[]>;
  /** Each task type's name by id (also the types Add Task offers). */
  taskTypes: Promise<Readonly<Record<string, string>>>;
  /** Whether the account may add tasks (`task:create`). */
  mayCreate: Promise<boolean>;
  /** Whether it may change what tasks wait for (`task:write`): Add and Remove dependencies, when `dependencies`. */
  mayWrite: Promise<boolean>;
  /** Shows each task's dependencies, editable (an item's page). */
  dependencies?: boolean;
  /** The tasks' notes with their authors (`task-note-list`), each under its task; without them, none. */
  notes?: Promise<readonly TaskNote[]>;
  /** Each task's materials as `MaterialLocation` shows them (`readShownMaterials`), under it; without them, none. */
  materials?: Promise<FeedMaterials>;
  /** The catalogue Add Material chooses from (`stock-item-list`): with any item in it and `mayWrite`, Add Material on each task. */
  stockItems?: Promise<readonly StockItemName[]>;
}

export interface JobTaskListFallbackProperties {
  locale: PlatformLocale;
}
