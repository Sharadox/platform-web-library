import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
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
  /** The person's running time entry (`time-entry-running-read`), so Start Timer hides while one runs. */
  timer: Promise<TimeEntry | null>;
  /** Whether the person may record time (`time-entry:create`, or their own as `assigned-task:write`). */
  mayTime: Promise<boolean>;
  /** The person's staff member, whose timer Start Timer starts; without it, no Start Timer. */
  staffMemberId?: string;
  /** The filter the page's address holds (`readFeedFilter`). */
  filter: FeedFilterValue;
  /** Where a job's page is: its id is added after (`/en/job/`). */
  jobHref?: string;
}
