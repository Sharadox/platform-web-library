import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobMaterialListProperties {
  locale: PlatformLocale;
  /** The materials of the job's tasks by task (`readShownMaterials`), on their way. */
  materials: Promise<FeedMaterials>;
  /** The job's tasks (`task-list`), on their way, to name each group (none when refused: the groups are named "Task"). */
  tasks: Promise<readonly TaskSummary[]>;
  /** The task types' names by id, on their way. */
  taskTypes: Promise<Readonly<Record<string, string>>>;
}
