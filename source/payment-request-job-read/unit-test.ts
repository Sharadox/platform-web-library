import { afterAll, beforeAll, expect, test } from "vitest";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { readPaymentRequestJob } from "@sharadox/platform-web-library/payment-request-job-read";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("reads a request's job, or null for a request of none", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 4000 }]);
  const [deposit] = await listJobPaymentRequests(database, job.jobId, test_.flow.options.payment);
  expect(await readPaymentRequestJob(database, deposit!.request.id)).toBe(job.jobId);
  const alone = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, amount: { amount: 1000, currency: "EUR" }, dueDate: "2027-01-10" },
    test_.flow.options.payment,
  );
  expect(await readPaymentRequestJob(database, alone.id)).toBeNull();
});
