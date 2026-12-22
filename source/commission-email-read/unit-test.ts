import { afterAll, beforeAll, expect, test } from "vitest";
import { readCommissionEmail } from "@sharadox/platform-web-library/commission-email-read";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import {
  createTestAcceptedJob,
  createTestPlatformFlow,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("tells the referrer what a job earned them, leading to their referrals", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  const { referrerPartyId } = await createTestReferral(platform, job.jobId);
  const commissionId = (await createJobCommission(database, job.jobId, flow))!;
  const message = {
    identifier: "commission-earned" as const,
    audience: "referrer" as const,
    subjectId: commissionId,
    jobId: job.jobId,
  };
  expect(await readCommissionEmail(server, database, message)).toEqual({
    identifier: "commission-earned",
    partyId: referrerPartyId,
    locale: "pt",
    values: { amount: "8,13\u00a0€" },
    page: { path: "your-referral" },
  });
  expect(
    await readCommissionEmail(server, database, { ...message, subjectId: "01900000-0000-7000-8000-000000000000" }),
  ).toBeNull();
});
