import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ScanTarget } from "@sharadox/platform-web-library/scan-target-read/type";

export interface ScanResultProperties {
  locale: PlatformLocale;
  /** The site's server action (`screen.perform`). */
  perform: PlatformPerform;
  /** The configuration's identifier words (`screen.words`): item types' and warehouses' names. */
  words: IdentifierWords;
  /** What the code names (`readScanTarget`), on its way. */
  target: Promise<ScanTarget>;
  /** The person's feed of the scanned item's job (`feed-read`), or null (a location, nothing, or refused). */
  feed: Promise<PlatformFeed | null>;
  /** Every task of the scanned item (`task-list`), for its strip; empty when not an item or refused. */
  tasks: Promise<readonly TaskSummary[]>;
  /** Whether the person may start and finish tasks (`task:write`, or their own as `assigned-task:write`). */
  mayWork: Promise<boolean>;
}
