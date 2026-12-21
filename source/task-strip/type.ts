import type { TaskState } from "@sharadox/work-web-library/task-state/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A task as the strip places it: what it depends on. */
export interface StripPlace {
  id: string;
  /** The tasks it depends on (`task_dependency`); ids outside the strip are ignored. */
  requiredTaskIds: readonly string[];
}

/** A task as the strip shows it. */
export interface StripTask extends StripPlace {
  /** Its task type's name in the locale. */
  name: string;
  state: TaskState;
}

export interface TaskStripProperties {
  locale: PlatformLocale;
  /** An item's (or a job's) tasks, in their order. */
  tasks: readonly StripTask[];
  /** The task being looked at, marked. */
  currentId?: string;
  /** The strip's name, read aloud ("Tasks in Order" unless told). */
  label?: string;
  className?: string;
}
