import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { finishTask } from "@sharadox/work-web-library/task-finish";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { tellReadyTasks } from "@sharadox/platform-web-library/task-ready-tell";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => platform.close());

test("tells staff each task that was blocked once it becomes ready, once", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await acceptTestJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const [cutting, sewing] = job.taskIds;
  const told = () =>
    platform.messages
      .filter((message) => message.identifier === "task-ready")
      .map((message) => [message.subjectId, message.audience, message.jobId]);
  // Waiting for the deposit, every task is blocked: nothing to tell yet.
  expect(await tellReadyTasks(database, flow, job.jobId)).toEqual([]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, flow.options.payment);
  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    { ...flow.options.payment, onEvent: undefined },
  );
  expect(await tellReadyTasks(database, flow, job.jobId)).toEqual([cutting]);
  expect(told()).toEqual([[cutting, "staff", job.jobId]]);
  await finishTask(database, { taskId: cutting! }, flow.options.workOperations);
  expect(await tellReadyTasks(database, flow, job.jobId)).toEqual([sewing]);
  expect(await tellReadyTasks(database, flow, job.jobId)).toEqual([]);
  expect(told()).toHaveLength(2);
});

test("looks at every open job when no job is given", async () => {
  const { server, flow } = platform;
  const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  // Accepting noted its blocked task.
  expect(
    await server.database
      .selectFrom("task_blocked_seen")
      .select("task_id")
      .where("task_id", "=", job.taskIds[0]!)
      .execute(),
  ).toHaveLength(1);
  const [deposit] = await listJobPaymentRequests(server.database, job.jobId, flow.options.payment);
  await recordPayment(
    server.database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: "R-2",
      paymentRequestIds: [deposit!.request.id],
    },
    { ...flow.options.payment, onEvent: undefined },
  );
  expect(await tellReadyTasks(server.database, flow)).toEqual([job.taskIds[0]]);
});
