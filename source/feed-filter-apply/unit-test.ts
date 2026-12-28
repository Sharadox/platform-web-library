import { expect, test } from "vitest";
import { applyFeedFilter, operationFeedInput } from "@sharadox/platform-web-library/feed-filter-apply";
import { EMPTY_FEED_FILTER } from "@sharadox/platform-web-library/feed-filter-read";
import type { Feed, FeedEntry } from "@sharadox/work-web-library/feed-order/type";

const entry = (id: string, more: Partial<FeedEntry> = {}): FeedEntry =>
  ({ task: { id }, priority: 0, deadline: null, urgent: false, blockers: [], ...more }) as FeedEntry;

const FEED: Feed = {
  now: [entry("a", { priority: 2, deadline: "2027-01-05" }), entry("b", { deadline: "2027-02-01" })],
  next: [entry("c", { priority: -1 })],
  onHold: [entry("d", { priority: -2, deadline: "2027-01-20" })],
  assignedToOthers: [entry("e")],
};
const ids = (feed: Feed) => Object.values(feed).map((entries: FeedEntry[]) => entries.map(({ task }) => task.id));

test("nothing the operation lacks: the feed as it came", () => {
  expect(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, urgent: true, priority: "higher", jobIds: ["x"] })).toEqual(
    FEED,
  );
});

test("by deadline: tasks due in the range; with a bound, those without a deadline go", () => {
  const range = (start: string, end: string) => ({ ...EMPTY_FEED_FILTER, deadline: { start, end } });
  expect(ids(applyFeedFilter(FEED, range("2027-01-01", "2027-01-31")))).toEqual([["a"], [], ["d"], []]);
  expect(ids(applyFeedFilter(FEED, range("2027-01-06", "")))).toEqual([["b"], [], ["d"], []]);
  expect(ids(applyFeedFilter(FEED, range("", "2027-01-05")))).toEqual([["a"], [], [], []]);
});

test("by lower priority: only the lowered tasks (the operation has a minimum, not a maximum)", () => {
  expect(ids(applyFeedFilter(FEED, { ...EMPTY_FEED_FILTER, priority: "lower" }))).toEqual([[], ["c"], ["d"], []]);
});

test("what feed-read narrows itself, and never a Role", () => {
  expect(operationFeedInput(EMPTY_FEED_FILTER, "en")).toEqual({ locale: "en" });
  const A = "0190aa00-0000-7000-8000-000000000001";
  expect(
    operationFeedInput(
      {
        workTypeIds: [A],
        everyWorkType: false,
        taskTypeIds: ["sewing"],
        jobIds: ["job-1"],
        clientIds: ["client-1"],
        deadline: { start: "2027-01-01", end: "" },
        assigneeIds: ["account-1"],
        urgent: true,
        priority: "higher",
      },
      "pt",
    ),
  ).toEqual({
    locale: "pt",
    filter: { taskTypeIds: ["sewing"], jobIds: ["job-1"], clientIds: ["client-1"] },
    workTypeIds: [A],
    assigneeIds: ["account-1"],
    urgent: true,
    minimumPriority: 1,
  });
  expect(
    operationFeedInput({ ...EMPTY_FEED_FILTER, workTypeIds: [A], everyWorkType: true, jobIds: ["j"] }, "en"),
  ).toEqual({ locale: "en", filter: { jobIds: ["j"] }, everyWorkType: true });
  expect(operationFeedInput({ ...EMPTY_FEED_FILTER, priority: "lower" }, "en")).toEqual({ locale: "en" });
});
