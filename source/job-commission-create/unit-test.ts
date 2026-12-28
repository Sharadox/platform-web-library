import { afterAll, beforeAll, expect, test } from "vitest";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import {
  createTestAcceptedJob,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("makes a referred job's commission on its total without tax, once", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  const { referralCodeId } = await createTestReferral(test_, job.jobId);
  const commissionId = await createJobCommission(database, job.jobId, test_.flow);
  const commission = await readCommission(database, { commissionId: commissionId! }, test_.flow.options.referral);
  expect(commission).toMatchObject({
    referralCodeId,
    state: "pending",
    baseAmount: { amount: 10_000 },
    amount: { amount: 500 },
  });
  expect(await createJobCommission(database, job.jobId, test_.flow)).toBe(commissionId);
});

test("makes none for a job not referred, or a code earning nothing", async () => {
  const { database } = test_.server;
  const alone = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  expect(await createJobCommission(database, alone.jobId, test_.flow)).toBeNull();
  const free = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  await createTestReferral(test_, free.jobId, { code: "ZERO2027", earning: { basisPoints: 0 } });
  expect(await createJobCommission(database, free.jobId, test_.flow)).toBeNull();
  expect(await database.selectFrom("job_commission").select("id").where("job_id", "=", free.jobId).execute()).toEqual(
    [],
  );
});
