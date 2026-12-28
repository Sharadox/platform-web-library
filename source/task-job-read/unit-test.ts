import { afterAll, beforeAll, expect, test } from "vitest";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ flow: { readOptionalTaskKeys: async () => ["installation"] } });
});
afterAll(() => test_.close());

test("reads each task's job and item, a job task without an item", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 4000 }]);
  const { createJobTasks } = await import("@sharadox/work-web-library/job-task-create");
  const [installationId] = await createJobTasks(database, job.jobId, { optionalKeys: ["installation"] });
  const places = await readTaskPlaces(database, [...job.taskIds, installationId!]);
  expect(places.get(job.taskIds[0]!)).toMatchObject({ jobId: job.jobId, itemId: job.itemIds[0] });
  expect(places.get(installationId!)).toMatchObject({ jobId: job.jobId, itemId: null });
  expect(await readTaskPlaces(database, [])).toEqual(new Map());
});
