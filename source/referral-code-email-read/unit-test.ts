import { afterAll, beforeAll, expect, test } from "vitest";
import { readReferralCodeEmail } from "@sharadox/platform-web-library/referral-code-email-read";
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

test("gives the referrer their new code, leading to their referrals", async () => {
  const { server } = platform;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const { referralCodeId, referrerPartyId } = await createTestReferral(platform, job.jobId, { code: "RITA2027" });
  const message = {
    identifier: "referral-code-created" as const,
    audience: "referrer" as const,
    subjectId: referralCodeId,
    jobId: null,
  };
  expect(await readReferralCodeEmail(server, server.database, message)).toEqual({
    identifier: "referral-code-created",
    partyId: referrerPartyId,
    locale: "pt",
    values: { code: "RITA2027" },
    page: { path: "your-referral" },
  });
  expect(
    await readReferralCodeEmail(server, server.database, {
      ...message,
      subjectId: "01900000-0000-7000-8000-000000000000",
    }),
  ).toBeNull();
});
