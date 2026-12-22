import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobItemListProperties {
  locale: PlatformLocale;
  /** The job's id, for each item's page (`/<locale>/job/<jobId>/item/<itemId>`). */
  jobId: string;
  items: Promise<Item[]>;
  /** The job's tasks (`task-list`), each item's shown on its card. */
  tasks: Promise<TaskSummary[]>;
  /** The job's totals (`job-total-read`), or null (an item without a price; prices hidden: amounts null). */
  totals: Promise<JobTotals | null>;
  /** Each task type's name by id. */
  taskTypes: Promise<Readonly<Record<string, string>>>;
  /** The configuration's words (item types' names). */
  words: IdentifierWords;
}
