import { afterAll, beforeAll, expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { refundPayment } from "@sharadox/payment-web-library/refund-create";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { createCommissionPayout } from "@sharadox/referral-web-library/commission-payout-create";
import { adjustJobCommission } from "@sharadox/platform-web-library/job-commission-adjust";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { updateJobCommission } from "@sharadox/platform-web-library/job-commission-update";
import {
  acceptTestJob,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

const euro = (amount: number) => createMoney(amount, "EUR");

/** A referred job (5%) of one €123 cushion (net €100), its deposit paid; answers its commission and the payment. */
async function referredJob(code: string) {
  const { database } = test_.server;
  const { options } = test_.flow;
  let referrerPartyId = "";
  const job = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }], {
    prepare: async ({ jobId }) => ({ referrerPartyId } = await createTestReferral(test_, jobId, { code })),
  });
  const { commission_id: commissionId } = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const [deposit] = await listJobPaymentRequests(database, job.jobId, options.payment);
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    options.payment,
  );
  const read = () => readCommission(database, { commissionId }, options.referral);
  return { job, commissionId, payment, referrerPartyId, read };
}

test("a refund lowers the commission's base by its net share, pending or earned, and a change order keeps it", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const { job, payment, read } = await referredJob("REF2027");
  expect(await read()).toMatchObject({ state: "pending", baseAmount: euro(10_000), amount: euro(500) });
  // €24.60 back, of €123: €20 of net.
  await refundPayment(database, { paymentId: payment.id, amount: euro(2_460), reason: "A mais." }, options.payment);
  expect(await read()).toMatchObject({ state: "pending", baseAmount: euro(8_000), amount: euro(400) });
  expect(await updateJobCommission(database, job.jobId, test_.flow)).toBe(true);
  expect(await read()).toMatchObject({ baseAmount: euro(8_000) });
  expect(await earnJobCommission(database, job.jobId, test_.flow)).toBe(true);
  await refundPayment(database, { paymentId: payment.id, amount: euro(1_230), reason: "Mais." }, options.payment);
  expect(await read()).toMatchObject({ state: "earned", baseAmount: euro(7_000), amount: euro(350) });
  expect(await adjustJobCommission(database, job.jobId, test_.flow)).toBe(false); // nothing changed
});

test("leaves a commission in a payout, and a job without one", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const { job, payment, referrerPartyId, read } = await referredJob("PAY2027");
  await earnJobCommission(database, job.jobId, test_.flow);
  await createCommissionPayout(
    database,
    { referrerPartyId, commissionIds: [(await read()).id], kind: "credit" },
    options.referral,
  );
  await refundPayment(database, { paymentId: payment.id, amount: euro(2_460), reason: "A mais." }, options.payment);
  expect(await read()).toMatchObject({ state: "in-payout", baseAmount: euro(10_000) });
  expect(await adjustJobCommission(database, job.jobId, test_.flow)).toBe(false);
  const plain = await acceptTestJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  expect(await adjustJobCommission(database, plain.jobId, test_.flow)).toBe(false);
});
