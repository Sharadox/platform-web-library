import { afterAll, beforeAll, expect, test } from "vitest";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { sendJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-send";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("sends a moment's drafts once, due today at the earliest", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 2, unitAmount: 4000 }]);
  const later = createPlatformFlow({ ...test_.server, now: () => new Date("2027-01-20T10:00:00Z") });
  expect(await sendJobPaymentRequests(database, { jobId: job.jobId, moment: "on-delivery" }, later)).toEqual([]);
  const [deposit, remaining] = await listJobPaymentRequests(database, job.jobId, later.options.payment);
  expect(await sendJobPaymentRequests(database, { jobId: job.jobId, moment: "before-delivery" }, later)).toEqual([
    remaining!.request.id,
  ]);
  const [depositAfter, remainingAfter] = await listJobPaymentRequests(database, job.jobId, later.options.payment);
  expect(remainingAfter!.request).toMatchObject({ state: "sent", dueDate: "2027-01-20" });
  expect(depositAfter!.request.dueDate).toBe(deposit!.request.dueDate);
  expect(await sendJobPaymentRequests(database, { jobId: job.jobId, moment: "before-delivery" }, later)).toEqual([]);
  const same = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 4000 }]);
  await sendJobPaymentRequests(database, { jobId: same.jobId, moment: "before-delivery" }, test_.flow);
  const [, sent] = await listJobPaymentRequests(database, same.jobId, test_.flow.options.payment);
  // Its draft was due on the first open day after acceptance: a later day stays as it is.
  expect(sent!.request).toMatchObject({ state: "sent", dueDate: "2027-01-05" });
});
