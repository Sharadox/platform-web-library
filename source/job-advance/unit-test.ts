import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { finishTask } from "@sharadox/work-web-library/task-finish";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { advanceJob } from "@sharadox/platform-web-library/job-advance";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import {
  acceptTestJob,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

const NOW = new Date("2027-01-04T10:00:00Z");
let test_: TestPlatformFlow;

beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => NOW });
});
afterAll(() => test_.close());

const pay = async (paymentRequestId: string, payerPartyId: string, amount: number) =>
  recordPayment(
    test_.server.database,
    {
      payerPartyId,
      amount: { amount, currency: "EUR" },
      method: "cash",
      reference: `R-${paymentRequestId.slice(-6)}`,
      paymentRequestIds: [paymentRequestId],
    },
    test_.flow.options.payment,
  );

test("takes a job from accepted to closed: the rest asked once done, ready and delivered said, closed once paid", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  const [deposit, remaining] = await listJobPaymentRequests(database, job.jobId, test_.flow.options.payment);
  expect(deposit!.request.state).toBe("sent");
  expect(remaining!.request.state).toBe("draft");
  await pay(deposit!.request.id, job.clientPartyId, 10_000);
  const before = await readJobProgress(database, job.jobId, test_.flow);
  expect(before).toEqual({
    accepted: true,
    canceled: false,
    ready: false,
    delivered: false,
    closed: false,
    paid: false,
  });
  for (const taskId of job.taskIds) await finishTask(database, { taskId }, test_.flow.options.workOperations);
  const messages = test_.messages.length;
  const { reminders } = test_.server.configuration;
  const reviewing = {
    ...test_.flow,
    server: {
      ...test_.server,
      configuration: {
        ...test_.server.configuration,
        reminders: { ...reminders, reviewAddress: "https://g.page/r/x" },
      },
    },
  };
  const after = await advanceJob(database, { jobId: job.jobId, before }, reviewing);
  // The review request, `reviewDaysAfterDelivery` days later at the start of the working day.
  expect(
    await database
      .selectFrom("reminder")
      .select(["identifier", "due_at"])
      .where("subject_id", "=", job.jobId)
      .execute(),
  ).toEqual([{ identifier: "review-request", due_at: new Date("2027-01-07T09:00:00Z") }]);
  expect(after).toMatchObject({ ready: true, delivered: true, paid: false, closed: false });
  expect(test_.messages.slice(messages).map((message) => message.identifier)).toEqual([
    "payment-requested",
    "job-ready",
    "job-delivered",
  ]);
  const again = await advanceJob(database, { jobId: job.jobId }, test_.flow);
  expect(again.closed).toBe(false);
  await pay(remaining!.request.id, job.clientPartyId, 10_000);
  expect(await readJobProgress(database, job.jobId, test_.flow)).toMatchObject({ paid: true, closed: true });
  expect(await advanceJob(database, { jobId: job.jobId }, test_.flow)).toMatchObject({ closed: true });
});

test("delivers a complete job the work hasn't delivered yet", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 3000 }]);
  for (const taskId of job.taskIds) {
    await database.insertInto("task_started").values({ task_id: taskId }).execute();
    await database.insertInto("task_finished").values({ task_id: taskId }).execute();
  }
  const before = await readJobProgress(database, job.jobId, test_.flow);
  expect(await advanceJob(database, { jobId: job.jobId, before }, test_.flow)).toMatchObject({ delivered: true });
  // No review address: no review request.
  expect(await database.selectFrom("reminder").select("id").where("subject_id", "=", job.jobId).execute()).toEqual([]);
});

test("leaves a job that isn't accepted as it is", async () => {
  const { jobId } = await createTestQuotationJob(test_.server.database, {
    clientPartyId: (await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 3000 }])).clientPartyId,
    items: [{ description: "Almofada", quantity: 1, unitAmount: 3000 }],
  });
  expect(await advanceJob(test_.server.database, { jobId }, test_.flow)).toMatchObject({
    accepted: false,
    ready: false,
  });
});

test("earns the commission once paid in full, or once delivered when the company says so", async () => {
  const { database } = test_.server;
  const configuration = test_.server.configuration;
  const delivered = createPlatformFlow(
    {
      ...test_.server,
      configuration: { ...configuration, referral: { ...configuration.referral, earnedWhen: "delivered" } },
    },
    { roleIds: test_.roleIds },
  );
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 5000 }], {
    flow: delivered,
    prepare: ({ jobId }) => createTestReferral(test_, jobId, { code: "ANA2028" }),
  });
  const { commission_id } = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const state = async () =>
    (await readCommission(database, { commissionId: commission_id }, delivered.options.referral)).state;
  await advanceJob(database, { jobId: job.jobId }, delivered);
  expect(await state()).toBe("pending");
  await database.insertInto("job_delivered").values({ job_id: job.jobId }).execute();
  await advanceJob(database, { jobId: job.jobId }, delivered);
  expect(await state()).toBe("earned");
});
