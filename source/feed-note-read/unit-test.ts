import { expect, test } from "vitest";
import { readFeedNotes } from "@sharadox/platform-web-library/feed-note-read";
import { pageOf } from "@sharadox/platform-web-library/test-fixture/operation-answer";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";

const task = (id: string, jobId: string) => ({ task: { id, jobId, clientId: "client-1" } });
const FEED = {
  feed: {
    now: [task("task-1", "job-1"), task("task-2", "job-1")],
    next: [task("task-3", "job-2")],
    onHold: [],
    assignedToOthers: [],
  },
  names: { taskTypes: {}, items: {} },
} as unknown as PlatformFeed;

test("the feed's tasks' notes with their authors, by task: one task-note-list per job, a task's own when refused", async () => {
  const note = (id: string, taskId: string) => ({
    id,
    taskId,
    text: id,
    createdAt: "2027-01-04T10:00:00.000Z",
    author: "Nilson",
  });
  const screen = createFixtureScreen({
    locale: "en",
    words: {},
    results: {
      "task-note-list": (input: { jobId?: string; taskId?: string }) =>
        input.jobId === "job-1"
          ? pageOf("task-note-list", [note("a", "task-1"), note("b", "task-9")])
          : input.taskId === "task-3"
            ? pageOf("task-note-list", [note("c", "task-3")])
            : (() => {
                throw new Error("scope");
              })(),
    },
  });
  expect(await readFeedNotes(screen, Promise.resolve(FEED))).toEqual({
    "task-1": [note("a", "task-1")],
    "task-3": [note("c", "task-3")],
  });
  expect(await readFeedNotes(screen, Promise.reject(new Error("refused")))).toEqual({});
});
