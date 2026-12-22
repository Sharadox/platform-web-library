import type { Feed, FeedFilter } from "@sharadox/work-web-library/feed-order/type";
import type { FeedNames } from "@sharadox/work-web-library/feed-view/type";

/**
 * What a feed may be narrowed to besides the work's own filter (task type, Role, job, client, deadline window): work
 * types (by default the person's own), people and priority. Every one given narrows it.
 */
export interface PlatformFeedFilter {
  /** Tasks of these work types' task types; left out, the person's own work types (none: no narrowing). */
  workTypeIds?: readonly string[];
  /** Every work type: no narrowing by work type, the person's own included. */
  everyWorkType?: boolean;
  /** Tasks assigned to one of these Accounts. */
  assigneeIds?: readonly string[];
  /** Tasks of at least this priority (P, the job's and the task's). */
  minimumPriority?: number;
  /** Only urgent tasks (`true`) or only the others (`false`). */
  urgent?: boolean;
}

/** Which feed view, and in which language its names are. */
export interface PlatformFeedReadInput extends PlatformFeedFilter {
  filter?: FeedFilter;
  /** One of the company's locales; its first when left out. */
  locale?: string;
}

/** A person's feed, what its cards are called, and the work types it was narrowed to. */
export interface PlatformFeed {
  feed: Feed;
  names: FeedNames & {
    /**
     * Each work type's words in the locale (`platform.work_type.<identifier>`), by id: always answered by
     * `readPlatformFeed`; optional so that a feed made by hand (a screen's fixture) may leave it out.
     */
    workTypes?: Record<string, string>;
  };
  /**
   * The work types the feed shows (the person's own unless told), or null when not narrowed by work type: always
   * answered by `readPlatformFeed`; optional as `names.workTypes`.
   */
  workTypeIds?: string[] | null;
}
