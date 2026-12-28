import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import {
  acceptTestJob,
  createTestAcceptedJob,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("lists a job's requests in order with their schedule moments, none for a request Finance added", async () => {
  const { database } = test_.server;
  const options = test_.flow.options.payment;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 2, unitAmount: 4000 }]);
  const added = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, amount: { amount: 1000, currency: "EUR" }, dueDate: "2027-01-10" },
    options,
  );
  await database
    .insertInto("job_payment_request")
    .values({ job_id: job.jobId, payment_request_id: added.id })
    .execute();
  const stepId = await inTransaction(database, async (transaction) => {
    const { id } = await transaction
      .insertInto("payment_schedule_step")
      .values({ key: "final", basis_points: 1000, position: 9 })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction
      .insertInto("payment_schedule_step_on_delivery")
      .values({ payment_schedule_step_id: id })
      .execute();
    return id;
  });
  const final = await createPaymentRequest(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: { amount: 800, currency: "EUR" },
      dueDate: "2027-01-10",
      scheduleStepId: stepId,
    },
    options,
  );
  await database
    .insertInto("job_payment_request")
    .values({ job_id: job.jobId, payment_request_id: final.id })
    .execute();
  const requests = await listJobPaymentRequests(database, job.jobId, options);
  expect(requests.map(({ moment, request }) => [moment, request.amount.amount])).toEqual([
    ["acceptance", 4000],
    ["before-delivery", 4000],
    [null, 1000],
    ["on-delivery", 800],
  ]);
  const empty = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 4000 }]);
  expect(await listJobPaymentRequests(database, empty.jobId, options)).toEqual([]);
});
