import { afterAll, beforeAll, expect, test } from "vitest";
import { cancelCommission } from "@sharadox/referral-web-library/commission-cancel";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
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

test("earns a pending commission once, never a canceled one", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  await createTestReferral(test_, job.jobId);
  const commissionId = (await createJobCommission(database, job.jobId, test_.flow))!;
  await cancelCommission(database, { commissionId, reason: "Desistiu." }, test_.flow.options.referral);
  expect(await earnJobCommission(database, job.jobId, test_.flow)).toBe(false);
});
