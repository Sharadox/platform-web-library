import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkItemListProperties {
  locale: PlatformLocale;
  /** The job's pieces (`item-list`), on their way. */
  items: Promise<readonly Item[]>;
  /** The job's tasks (`task-list`), or null when the account may not read them: then no steps show. */
  tasks: Promise<readonly TaskSummary[] | null>;
  /** The task types' names by id, in the locale; a step without one is "Step 2". */
  taskTypes: Promise<Readonly<Record<string, string>>>;
}
