import type { Feed, FeedFilter } from "@sharadox/work-web-library/feed-order/type";
import type { FeedNames } from "@sharadox/work-web-library/feed-view/type";

/** Which feed view, and in which language its names are. */
export interface PlatformFeedReadInput {
  filter?: FeedFilter;
  /** One of the company's locales; its first when left out. */
  locale?: string;
}

/** A person's feed and what its cards are called. */
export interface PlatformFeed {
  feed: Feed;
  names: FeedNames;
}
