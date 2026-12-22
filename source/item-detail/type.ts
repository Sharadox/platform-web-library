import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ItemDetailProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The item's job: its number links back to it. */
  job: Promise<{ id: string; number: string }>;
  item: Promise<Item>;
  /** The job's tasks: the item's own give its state. */
  tasks: Promise<TaskSummary[]>;
  /** The configuration's words (the item type's name). */
  words: IdentifierWords;
  /** Whether the account may change items (`item:write`). */
  mayWrite: Promise<boolean>;
}
