import { expect, test } from "vitest";
import { EMPTY_FEED_FILTER, readFeedFilter } from "@sharadox/platform-web-library/feed-filter-read";

const A = "0190aa00-0000-7000-8000-000000000001";
const B = "0190aa00-0000-7000-8000-000000000002";

test("an empty address is the whole feed", () => {
  expect(readFeedFilter({})).toEqual(EMPTY_FEED_FILTER);
  expect(readFeedFilter(new URLSearchParams())).toEqual(EMPTY_FEED_FILTER);
});

test("every filter read from the address, as Next.js gives it or as the browser has it", () => {
  const expected = {
    workTypeIds: [A, B],
    jobIds: [A],
    clientIds: [B],
    deadline: { start: "2027-01-04", end: "2027-01-31" },
    priorities: ["urgent", "lower"],
    person: "others",
  };
  expect(
    readFeedFilter({
      "work-type": `${A},${B}`,
      job: [A],
      client: B,
      "deadline-start": "2027-01-04",
      "deadline-end": "2027-01-31",
      priority: "urgent,lower",
      person: "others",
    }),
  ).toEqual(expected);
  expect(
    readFeedFilter(
      new URLSearchParams(
        `work-type=${A}&work-type=${B}&job=${A}&client=${B}&deadline-start=2027-01-04&deadline-end=2027-01-31&priority=urgent,lower&person=others`,
      ),
    ),
  ).toEqual(expected);
});

test("what can't be a filter is left out: wrong ids, days, priorities and people, and repeats", () => {
  expect(
    readFeedFilter({
      "work-type": `${A},${A},nope,`,
      job: "'; drop",
      "deadline-start": "tomorrow",
      "deadline-end": "2027-13",
      priority: "urgent,soon,urgent",
      person: "everyone",
    }),
  ).toEqual({ ...EMPTY_FEED_FILTER, workTypeIds: [A], priorities: ["urgent"] });
  expect(readFeedFilter({ person: "mine" }).person).toBe("mine");
  expect(readFeedFilter({ "work-type": Array.from({ length: 80 }, () => A).join(",") }).workTypeIds).toEqual([A]);
});
