import { afterAll, beforeAll, expect, test } from "vitest";
import { readCommissionEmail } from "@sharadox/platform-web-library/commission-email-read";
import { createJobCommission } from "@sharadox/platform-web-library/job-commission-create";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
import { createCommissionPayout } from "@sharadox/referral-web-library/commission-payout-create";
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

test("tells the referrer what a payout paid them: a cash payout's net of the tax withheld, a credit's whole amount", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const options = { ...flow.options.referral, withholdingBasisPoints: 2500 };
  for (const kind of ["cash", "credit"] as const) {
    const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
    const { referrerPartyId } = await createTestReferral(platform, job.jobId, { code: `PAY${kind.toUpperCase()}` });
    const commissionId = (await createJobCommission(database, job.jobId, flow))!;
    await earnJobCommission(database, job.jobId, flow);
    const payout = await createCommissionPayout(
      database,
      { referrerPartyId, commissionIds: [commissionId], kind },
      options,
    );
    expect(
      await readCommissionEmail(server, database, {
        identifier: "commission-paid",
        audience: "referrer",
        subjectId: payout.id,
        jobId: null,
      }),
    ).toEqual({
      identifier: "commission-paid",
      partyId: referrerPartyId,
      locale: "pt",
      values: { amount: kind === "cash" ? "6,10\u00a0€" : "8,13\u00a0€" },
      page: { path: "your-referral" },
    });
  }
  expect(
    await readCommissionEmail(server, database, {
      identifier: "commission-paid",
      audience: "referrer",
      subjectId: "01900000-0000-7000-8000-000000000000",
      jobId: null,
    }),
  ).toBeNull();
});
