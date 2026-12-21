import { expect, test } from "vitest";
import { applyFeedFilter, operationFeedFilter } from "@sharadox/platform-web-library/feed-filter-apply";
import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import type { Feed, FeedEntry } from "@sharadox/work-web-library/feed-order/type";

const entry = (id: string, fields: Partial<FeedEntry["task"]>, more: Partial<FeedEntry> = {}): FeedEntry =>
  ({
    task: { id, taskTypeId: "sewing", jobId: "job-1", clientId: "client-1", ...fields },
    priority: 0,
    deadline: null,
    urgent: false,
    blockers: [],
    ...more,
  }) as FeedEntry;

const FEED: Feed = {
  now: [
    entry("a", {}, { priority: 2, deadline: "2027-01-05", urgent: true }),
    entry("b", { taskTypeId: "upholstery", jobId: "job-2", clientId: "client-2" }, { deadline: "2027-02-01" }),
  ],
  next: [entry("c", { taskTypeId: "upholstery" }, { priority: -1 })],
  onHold: [entry("d", { jobId: "job-2" })],
  assignedToOthers: [entry("e", { taskTypeId: "upholstery", clientId: "client-2" })],
};
const ids = (feed: Feed) => Object.values(feed).map((entries: FeedEntry[]) => entries.map(({ task }) => task.id));

test("no filter: the whole feed", () => {
  expect(applyFeedFilter(FEED, EMPTY_FEED_FILTER)).toEqual(FEED);
});

test("by work type, job and client: any value of each list, every list at once", () => {
  expect(ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, workTypeIds: ["upholstery"] }))).toEqual([
    ["b"],
    ["c"],
    [],
    ["e"],
  ]);
  expect(ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, jobIds: ["job-2"] }))).toEqual([["b"], [], ["d"], []]);
  expect(
    ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, clientIds: ["client-2"], workTypeIds: ["upholstery"] })),
  ).toEqual([["b"], [], [], ["e"]]);
});

test("by deadline: tasks due in the range; with a bound, those without a deadline go", () => {
  const range = (start: string, end: string) => ({ ...EMPTY_FEED_FILTER, deadline: { start, end } });
  expect(ids(applyFeedFilter(FEED, range("2027-01-01", "2027-01-31")))).toEqual([["a"], [], [], []]);
  expect(ids(applyFeedFilter(FEED, range("2027-01-06", "")))).toEqual([["b"], [], [], []]);
  expect(ids(applyFeedFilter(FEED, range("", "2027-01-05")))).toEqual([["a"], [], [], []]);
});

test("by priority: urgent, raised or lowered, any of those chosen", () => {
  const priorities = (...chosen: ("urgent" | "higher" | "lower")[]) => ({ ...EMPTY_FEED_FILTER, priorities: chosen });
  expect(ids(applyFeedFilter(FEED, priorities("urgent")))).toEqual([["a"], [], [], []]);
  expect(ids(applyFeedFilter(FEED, priorities("higher", "lower")))).toEqual([["a"], ["c"], [], []]);
});

test("by person: the person's own tasks, or those assigned to others", () => {
  expect(ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, person: "mine" }))).toEqual([["a", "b"], ["c"], ["d"], []]);
  expect(ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, person: "others" }))).toEqual([[], [], [], ["e"]]);
});

test("what the feed operation narrows itself: the work types, never the Roles", () => {
  expect(operationFeedFilter(EMPTY_FEED_FILTER)).toBeUndefined();
  expect(operationFeedFilter({ ...EMPTY_FEED_FILTER, workTypeIds: ["sewing"], jobIds: ["job-1"] })).toEqual({
    taskTypeIds: ["sewing"],
  });
});
