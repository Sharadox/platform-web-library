import { expect, test } from "vitest";
import { EMPTY_FEED_FILTER, readFeedFilter } from "@sharadox/platform-web-library/feed-filter-read";
import { writeFeedFilter } from "@sharadox/platform-web-library/feed-filter-write";

const A = "0190aa00-0000-7000-8000-000000000001";

test("a filter as the address's query, read back the same; the whole feed has none", () => {
  expect(writeFeedFilter(EMPTY_FEED_FILTER)).toBe("");
  const filter = {
    workTypeIds: [A],
    jobIds: [A],
    clientIds: [A],
    deadline: { start: "2027-01-04", end: "" },
    priorities: ["higher" as const],
    person: "mine" as const,
  };
  const query = writeFeedFilter(filter);
  expect(query).toBe(`work-type=${A}&job=${A}&client=${A}&deadline-start=2027-01-04&priority=higher&person=mine`);
  expect(readFeedFilter(new URLSearchParams(query))).toEqual(filter);
});
