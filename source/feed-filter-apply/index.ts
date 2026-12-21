import type { Feed, FeedEntry, FeedFilter } from "@sharadox/work-web-library/feed-order/type";
import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";

/** Whether a list is empty (everything) or holds the value. */
const allows = (list: readonly string[], value: string) => list.length === 0 || list.includes(value);

/**
 * A feed narrowed by every filter (`feed-read` narrows the work types itself; the job, client, deadline, priority
 * and person are narrowed here, as the operation has no such filters, or only Roles', which the screens never use).
 * Each section keeps its order; "mine" leaves out Assigned to Others, "others" keeps only it.
 *
 * @example
 * applyFeedFilter(feed, { ...EMPTY_FEED_FILTER, priorities: ["urgent"] });
 */
export function applyFeedFilter(feed: Feed, filter: FeedFilterValue): Feed {
  const { start, end } = filter.deadline;
  const keeps = ({ task, deadline, urgent, priority }: FeedEntry) =>
    allows(filter.workTypeIds, task.taskTypeId) &&
    allows(filter.jobIds, task.jobId) &&
    allows(filter.clientIds, task.clientId) &&
    (!(start || end) || (deadline !== null && (!start || deadline >= start) && (!end || deadline <= end))) &&
    (filter.priorities.length === 0 ||
      filter.priorities.some((chosen) =>
        chosen === "urgent" ? urgent : chosen === "higher" ? priority > 0 : priority < 0,
      ));
  const own = filter.person !== "others";
  const others = filter.person !== "mine";
  return {
    now: own ? feed.now.filter(keeps) : [],
    next: own ? feed.next.filter(keeps) : [],
    onHold: own ? feed.onHold.filter(keeps) : [],
    assignedToOthers: others ? feed.assignedToOthers.filter(keeps) : [],
  };
}

/**
 * What `feed-read`'s own filter takes from the screen's: the work types (never Roles: the owner's feed is filtered
 * by work type, not by Role), or nothing.
 *
 * @example
 * screen.read("feed-read", { filter: operationFeedFilter(filter), locale });
 */
export function operationFeedFilter(filter: FeedFilterValue): FeedFilter | undefined {
  return filter.workTypeIds.length > 0 ? { taskTypeIds: filter.workTypeIds } : undefined;
}
