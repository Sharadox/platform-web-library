import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface FeedPageProperties {
  screen: PlatformScreen;
  /** The page's address's filter (`readFeedFilter(await searchParams)`). */
  filter: FeedFilterValue;
  /**
   * The person's staff member, whose timer Start Timer starts (`time-entry-start` needs it); without it, no Start
   * Timer. The registry has no operation answering the caller's own staff member yet.
   */
  staffMemberId?: string;
}
