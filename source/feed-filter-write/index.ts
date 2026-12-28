import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";

/**
 * The feed's filter as the address's query (without "?"; "" for the default feed), as `readFeedFilter` reads it, so a
 * view can be shared.
 *
 * @example
 * router.replace(`?${writeFeedFilter(filter)}`, { scroll: false });
 */
export function writeFeedFilter(filter: FeedFilterValue): string {
  const parameters: [string, string][] = [
    ["every-work-type", filter.everyWorkType ? "true" : ""],
    ["work-type", filter.everyWorkType ? "" : filter.workTypeIds.join(",")],
    ["task-type", filter.taskTypeIds.join(",")],
    ["job", filter.jobIds.join(",")],
    ["client", filter.clientIds.join(",")],
    ["deadline-start", filter.deadline.start],
    ["deadline-end", filter.deadline.end],
    ["person", filter.assigneeIds.join(",")],
    ["urgent", filter.urgent ? "true" : ""],
    ["priority", filter.priority ?? ""],
  ];
  return parameters
    .filter(([, value]) => value !== "")
    .map(([name, value]) => `${name}=${encodeURIComponent(value).replaceAll("%2C", ",")}`)
    .join("&");
}
