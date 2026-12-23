import { afterAll, beforeAll, expect, test } from "vitest";
import { createJobPaymentSchedule } from "@sharadox/platform-web-library/job-payment-schedule-create";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("asks the schedule's shares of the total, sends the deposit, and makes nothing twice", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "curtain", quantity: 2.5, unitAmount: 12_001 }]);
  const ids = await createJobPaymentSchedule(database, job.jobId, test_.flow);
  expect(ids).toHaveLength(2);
  const requests = await listJobPaymentRequests(database, job.jobId, test_.flow.options.payment);
  expect(
    requests.map(({ moment, request }) => [
      moment,
      request.amount.amount,
      request.gates,
      request.state,
      request.payerPartyId,
      request.dueDate,
    ]),
  ).toEqual([
    ["acceptance", 15_002, ["start"], "sent", job.clientPartyId, "2027-01-04"],
    // A draft is due on the first open day after today until it is sent.
    ["before-delivery", 15_001, ["delivery"], "draft", job.clientPartyId, "2027-01-05"],
  ]);
  expect(test_.messages.at(-1)).toEqual({
    identifier: "payment-requested",
    audience: "client",
    subjectId: ids[0],
    jobId: job.jobId,
  });
  expect(await createJobPaymentSchedule(database, job.jobId, test_.flow)).toEqual([]);
});

test("asks nothing of a job costing nothing, or of a company without a schedule", async () => {
  const { database } = test_.server;
  const free = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 0 }]);
  expect(await createJobPaymentSchedule(database, free.jobId, test_.flow)).toEqual([]);
  const steps = await database.selectFrom("payment_schedule_step").select("id").execute();
  await database
    .insertInto("configuration_retired")
    .values(steps.map(({ id }) => ({ table_name: "payment_schedule_step", row_id: id })))
    .execute();
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 5000 }]);
  expect(await createJobPaymentSchedule(database, job.jobId, test_.flow)).toEqual([]);
});

test("a draft's due day skips the company's closures: the first open day after today", async () => {
  const closed = await createTestPlatformFlow({
    now: () => new Date("2026-12-23T10:00:00Z"),
    configuration: {
      ...EXAMPLE_PLATFORM_CONFIGURATION,
      scheduling: {
        ...EXAMPLE_PLATFORM_CONFIGURATION.scheduling,
        closures: [{ from: "2026-12-24", to: "2027-01-03" }],
      },
    },
  });
  try {
    const job = await createTestAcceptedJob(closed, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
    await createJobPaymentSchedule(closed.server.database, job.jobId, closed.flow);
    const requests = await listJobPaymentRequests(closed.server.database, job.jobId, closed.flow.options.payment);
    expect(requests.map(({ request }) => [request.state, request.dueDate])).toEqual([
      ["sent", "2026-12-23"],
      ["draft", "2027-01-04"],
    ]);
  } finally {
    await closed.close();
  }
});
