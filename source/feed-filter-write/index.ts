import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";

/**
 * The feed's filter as the address's query (without "?"; "" for the whole feed), as `readFeedFilter` reads it, so a
 * view can be shared.
 *
 * @example
 * router.replace(`?${writeFeedFilter(filter)}`, { scroll: false });
 */
export function writeFeedFilter(filter: FeedFilterValue): string {
  const parameters: [string, string][] = [
    ["work-type", filter.workTypeIds.join(",")],
    ["job", filter.jobIds.join(",")],
    ["client", filter.clientIds.join(",")],
    ["deadline-start", filter.deadline.start],
    ["deadline-end", filter.deadline.end],
    ["priority", filter.priorities.join(",")],
    ["person", filter.person ?? ""],
  ];
  return parameters
    .filter(([, value]) => value !== "")
    .map(([name, value]) => `${name}=${encodeURIComponent(value).replaceAll("%2C", ",")}`)
    .join("&");
}
