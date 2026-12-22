import { expect, test } from "vitest";
import { EMPTY_FEED_FILTER, readFeedFilter } from "@sharadox/platform-web-library/feed-filter-read";
import { writeFeedFilter } from "@sharadox/platform-web-library/feed-filter-write";
import type { FeedFilterValue } from "@sharadox/platform-web-library/feed-filter/type";

const A = "0190aa00-0000-7000-8000-000000000001";

test("a filter as the address's query, read back the same; the default feed has none", () => {
  expect(writeFeedFilter(EMPTY_FEED_FILTER)).toBe("");
  const filter: FeedFilterValue = {
    workTypeIds: [A],
    everyWorkType: false,
    taskTypeIds: [A],
    jobIds: [A],
    clientIds: [A],
    deadline: { start: "2027-01-04", end: "" },
    assigneeIds: [A],
    urgent: true,
    priority: "higher",
  };
  const query = writeFeedFilter(filter);
  expect(query).toBe(
    `work-type=${A}&task-type=${A}&job=${A}&client=${A}&deadline-start=2027-01-04&person=${A}&urgent=true&priority=higher`,
  );
  expect(readFeedFilter(new URLSearchParams(query))).toEqual(filter);
});

test("every work type is written instead of the chosen ones", () => {
  const filter = { ...EMPTY_FEED_FILTER, workTypeIds: [A], everyWorkType: true };
  expect(writeFeedFilter(filter)).toBe("every-work-type=true");
});
