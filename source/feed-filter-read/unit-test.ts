import { expect, test } from "vitest";
import { EMPTY_FEED_FILTER, readFeedFilter } from "@sharadox/platform-web-library/feed-filter-read";

const A = "0190aa00-0000-7000-8000-000000000001";
const B = "0190aa00-0000-7000-8000-000000000002";

test("an empty address is the person's own work types, nothing else narrowed", () => {
  expect(readFeedFilter({})).toEqual(EMPTY_FEED_FILTER);
  expect(readFeedFilter(new URLSearchParams())).toEqual(EMPTY_FEED_FILTER);
});

test("every filter read from the address, as Next.js gives it or as the browser has it", () => {
  const expected = {
    workTypeIds: [A, B],
    everyWorkType: false,
    taskTypeIds: [B],
    jobIds: [A],
    clientIds: [B],
    deadline: { start: "2027-01-04", end: "2027-01-31" },
    assigneeIds: [A],
    urgent: true,
    priority: "lower",
  };
  expect(
    readFeedFilter({
      "work-type": `${A},${B}`,
      "task-type": B,
      job: [A],
      client: B,
      "deadline-start": "2027-01-04",
      "deadline-end": "2027-01-31",
      person: A,
      urgent: "true",
      priority: "lower",
    }),
  ).toEqual(expected);
  expect(
    readFeedFilter(
      new URLSearchParams(
        `work-type=${A}&work-type=${B}&task-type=${B}&job=${A}&client=${B}&deadline-start=2027-01-04&deadline-end=2027-01-31&person=${A}&urgent=true&priority=lower`,
      ),
    ),
  ).toEqual(expected);
});

test("every work type leaves the chosen ones out", () => {
  expect(readFeedFilter({ "work-type": A, "every-work-type": "true" })).toEqual({
    ...EMPTY_FEED_FILTER,
    everyWorkType: true,
  });
});

test("what can't be a filter is left out: wrong ids, days, priorities, flags and repeats", () => {
  expect(
    readFeedFilter({
      "work-type": `${A},${A},nope,`,
      job: "'; drop",
      person: "mine",
      "deadline-start": "tomorrow",
      "deadline-end": "2027-13",
      priority: "soon,higher",
      urgent: "yes",
      "every-work-type": "1",
    }),
  ).toEqual({ ...EMPTY_FEED_FILTER, workTypeIds: [A], priority: "higher" });
  expect(readFeedFilter({ "work-type": Array.from({ length: 80 }, () => A).join(",") }).workTypeIds).toEqual([A]);
});
