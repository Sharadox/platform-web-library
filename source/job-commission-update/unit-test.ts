import { afterAll, beforeAll, expect, test } from "vitest";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
import { updateJobCommission } from "@sharadox/platform-web-library/job-commission-update";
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

test("recomputes a pending commission on the job's total now, and leaves an earned one", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  await createTestReferral(test_, job.jobId);
  const commissionId = (await createJobCommission(database, job.jobId, test_.flow))!;
  await database
    .updateTable("item_price")
    .set({ unit_amount: 24_600 })
    .where("item_id", "=", job.itemIds[0]!)
    .execute();
  expect(await updateJobCommission(database, job.jobId, test_.flow)).toBe(true);
  const read = () => readCommission(database, { commissionId }, test_.flow.options.referral);
  expect((await read()).amount.amount).toBe(1000);
  expect(await earnJobCommission(database, job.jobId, test_.flow)).toBe(true);
  expect(await earnJobCommission(database, job.jobId, test_.flow)).toBe(false);
  await database
    .updateTable("item_price")
    .set({ unit_amount: 12_300 })
    .where("item_id", "=", job.itemIds[0]!)
    .execute();
  expect(await updateJobCommission(database, job.jobId, test_.flow)).toBe(false);
  expect(await read()).toMatchObject({ state: "earned", amount: { amount: 1000 } });
});

test("waits while an item has no price, and lets any other failure through", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  await createTestReferral(test_, job.jobId, { code: "RUI2027" });
  await createJobCommission(database, job.jobId, test_.flow);
  await expect(
    updateJobCommission(database, job.jobId, { options: { ...test_.flow.options, work: null as never } }),
  ).rejects.toThrow();
  await database.deleteFrom("item_price").where("item_id", "=", job.itemIds[0]!).execute();
  expect(await updateJobCommission(database, job.jobId, test_.flow)).toBe(false);
});

test("has nothing to do for a job without a commission", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  expect(await updateJobCommission(database, job.jobId, test_.flow)).toBe(false);
  expect(await earnJobCommission(database, job.jobId, test_.flow)).toBe(false);
});
