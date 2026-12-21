import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { adjustJobPayments } from "@sharadox/platform-web-library/job-payment-adjust";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestAcceptedJob, TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

const euro = (amount: number) => ({ amount, currency: "EUR" });
const requests = async (jobId: string) =>
  (await listJobPaymentRequests(test_.server.database, jobId, test_.flow.options.payment)).map(({ request }) => [
    request.amount.amount,
    request.state,
  ]);
const adjust = (jobId: string, amount: number) =>
  adjustJobPayments(test_.server.database, { jobId, difference: euro(amount) }, test_.flow);
const pay = (job: TestAcceptedJob, paymentRequestId: string, amount: number) =>
  recordPayment(
    test_.server.database,
    {
      payerPartyId: job.clientPartyId,
      amount: euro(amount),
      method: "cash",
      reference: `R-${paymentRequestId.slice(-6)}`,
      allocations: [{ paymentRequestId, amount: euro(amount) }],
    },
    test_.flow.options.payment,
  );

test("puts a change on the last request still owing, canceling one left with nothing", async () => {
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 2, unitAmount: 5000 }]);
  expect(await adjust(job.jobId, 0)).toEqual({ type: "none" });
  expect(await adjust(job.jobId, 2000)).toMatchObject({ type: "updated" });
  expect(await requests(job.jobId)).toEqual([
    [5000, "sent"],
    [7000, "draft"],
  ]);
  expect(await adjust(job.jobId, -7000)).toMatchObject({ type: "canceled" });
  expect(await requests(job.jobId)).toEqual([
    [5000, "sent"],
    [7000, "canceled"],
  ]);
});

test("never lowers a request below what it holds, and asks a new request when nothing is owing", async () => {
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }]);
  const [deposit, remaining] = await listJobPaymentRequests(
    test_.server.database,
    job.jobId,
    test_.flow.options.payment,
  );
  await pay(job, remaining!.request.id, 1000);
  expect(await adjust(job.jobId, -6000)).toMatchObject({ type: "updated", paymentRequestId: remaining!.request.id });
  await pay(job, deposit!.request.id, 5000);
  expect(await requests(job.jobId)).toEqual([
    [5000, "paid"],
    [1000, "paid"],
  ]);
  expect(await adjust(job.jobId, -500)).toEqual({ type: "none" });
  const created = await adjust(job.jobId, 2500);
  expect(created).toMatchObject({ type: "created" });
  expect(await requests(job.jobId)).toEqual([
    [5000, "paid"],
    [1000, "paid"],
    [2500, "sent"],
  ]);
});
