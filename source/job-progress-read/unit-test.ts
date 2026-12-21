import { afterAll, beforeAll, expect, test } from "vitest";
import { addTestTask } from "@sharadox/work-web-library/test-job-fixture";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("reads a job ready once each active item has a finished task and nothing open", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [
    { itemType: "cushion", quantity: 1, unitAmount: 3000 },
    { itemType: "cushion", quantity: 1, unitAmount: 3000 },
  ]);
  const [first, second] = job.taskIds;
  const read = () => readJobProgress(database, job.jobId, test_.flow);
  expect(await read()).toEqual({
    accepted: true,
    canceled: false,
    ready: false,
    delivered: false,
    closed: false,
    paid: false,
  });
  const { task_type_id } = await database
    .selectFrom("task")
    .select("task_type_id")
    .where("id", "=", first!)
    .executeTakeFirstOrThrow();
  await database.insertInto("task_started").values({ task_id: first! }).execute();
  await database.insertInto("task_finished").values({ task_id: first! }).execute();
  await database.insertInto("task_canceled").values({ task_id: second! }).execute();
  expect((await read()).ready).toBe(false);
  await addTestTask(database, { itemId: job.itemIds[1]! }, task_type_id, ["started", "finished"]);
  await database.insertInto("item_canceled").values({ item_id: job.itemIds[0]! }).execute();
  await addTestTask(database, { itemId: job.itemIds[1]! }, task_type_id, ["canceled"]);
  expect((await read()).ready).toBe(true);
  await database.insertInto("item_canceled").values({ item_id: job.itemIds[1]! }).execute();
  expect((await read()).ready).toBe(false);
});
