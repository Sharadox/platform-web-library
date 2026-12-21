import { expect, test } from "vitest";
import { readRunningTimer } from "@sharadox/platform-web-library/running-timer-read";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

const ENTRY = {
  id: "entry-1",
  taskId: "task-1",
  jobId: "job-1",
  staffMemberId: "staff-1",
  staffMemberName: "Nilson Tavares",
  startedAt: new Date("2027-01-04T09:00:00Z"),
  endedAt: null,
  minutes: 42,
  running: true,
  manual: false,
  labor: true,
};
const TASK = { id: "task-1", jobId: "job-1", jobNumber: "LPD-2027-0012", itemId: "item-1", taskTypeId: "type-1" };
const feed = (entries: object[]) => ({
  feed: { now: entries.map((task) => ({ task })), next: [], onHold: [], assignedToOthers: [] },
  names: { taskTypes: { "type-1": "Upholstery" }, items: { "item-1": "Three-seat sofa" } },
});

test("the running timer with its task, item and job, from the person's feed of that job", async () => {
  let asked: unknown;
  const screen = createFixtureScreen({
    results: {
      "time-entry-running-read": ENTRY,
      "feed-read": (input: unknown) => ((asked = input), feed([TASK])),
    },
  });
  expect(await readRunningTimer(screen)).toEqual({
    staffMemberId: "staff-1",
    taskId: "task-1",
    jobId: "job-1",
    startedAt: ENTRY.startedAt,
    task: "Upholstery",
    item: "Three-seat sofa",
    job: "LPD-2027-0012",
  });
  expect(asked).toEqual({ filter: { jobIds: ["job-1"] }, locale: "en" });
});

test("a task outside the person's feed: its task and job read on their own", async () => {
  const screen = createFixtureScreen({
    locale: "pt",
    results: {
      "time-entry-running-read": ENTRY,
      "feed-read": feed([]),
      "task-read": { id: "task-1", taskTypeId: "type-1", itemId: null },
      "job-read": { number: "LPD-2027-0099" },
    },
  });
  expect(await readRunningTimer(screen)).toMatchObject({ task: "Upholstery", item: null, job: "LPD-2027-0099" });
});

test("what the person may not read is left out; no timer, or none readable, is null", async () => {
  const screen = createFixtureScreen({ results: { "time-entry-running-read": ENTRY } });
  expect(await readRunningTimer(screen)).toMatchObject({ task: null, item: null, job: null, taskId: "task-1" });
  const unknownType = createFixtureScreen({
    results: { "time-entry-running-read": ENTRY, "feed-read": feed([]), "task-read": { taskTypeId: "x", itemId: "y" } },
  });
  expect(await readRunningTimer(unknownType)).toMatchObject({ task: null, item: null });
  expect(await readRunningTimer(createFixtureScreen({ results: { "time-entry-running-read": null } }))).toBeNull();
  expect(await readRunningTimer(createFixtureScreen())).toBeNull();
});
