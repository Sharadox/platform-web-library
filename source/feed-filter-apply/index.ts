import type { Feed, FeedEntry, FeedFilter } from "@sharadox/work-web-library/feed-order/type";
import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";
import type { PlatformFeedReadInput } from "@sharadox/platform-web-library/platform-feed-read/type";

/**
 * A feed narrowed by what `feed-read` can't narrow itself: the deadline range (its window is when a task could be
 * worked on, not when it is due) and Lower Priority (it takes a minimum, not a maximum). Each section keeps its order.
 *
 * @example
 * applyFeedFilter(feed, { ...EMPTY_FEED_FILTER, priority: "lower" });
 */
export function applyFeedFilter(feed: Feed, filter: FeedFilterValue): Feed {
  const { start, end } = filter.deadline;
  const keeps = ({ deadline, priority }: FeedEntry) =>
    (!(start || end) || (deadline !== null && (!start || deadline >= start) && (!end || deadline <= end))) &&
    (filter.priority !== "lower" || priority < 0);
  return {
    now: feed.now.filter(keeps),
    next: feed.next.filter(keeps),
    onHold: feed.onHold.filter(keeps),
    assignedToOthers: feed.assignedToOthers.filter(keeps),
  };
}

/**
 * `feed-read`'s input for the screen's filter: the work types (none: the person's own; or every one), task types,
 * jobs, clients, assignees, urgency and Higher Priority (a minimum of 1), in the locale; never Roles (the owner's
 * feed is filtered by work type, not by Role).
 *
 * @example
 * screen.read("feed-read", operationFeedInput(filter, locale));
 */
export function operationFeedInput(filter: FeedFilterValue, locale: string): PlatformFeedReadInput {
  const own: FeedFilter = {
    ...(filter.taskTypeIds.length > 0 ? { taskTypeIds: filter.taskTypeIds } : {}),
    ...(filter.jobIds.length > 0 ? { jobIds: filter.jobIds } : {}),
    ...(filter.clientIds.length > 0 ? { clientIds: filter.clientIds } : {}),
  };
  return {
    locale,
    ...(Object.keys(own).length > 0 ? { filter: own } : {}),
    ...(filter.everyWorkType
      ? { everyWorkType: true }
      : filter.workTypeIds.length > 0
        ? { workTypeIds: filter.workTypeIds }
        : {}),
    ...(filter.assigneeIds.length > 0 ? { assigneeIds: filter.assigneeIds } : {}),
    ...(filter.urgent ? { urgent: true } : {}),
    ...(filter.priority === "higher" ? { minimumPriority: 1 } : {}),
  };
}
