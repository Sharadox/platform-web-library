import { afterAll, beforeAll, expect, test } from "vitest";
import { createApproval } from "@sharadox/work-web-library/approval-create";
import { readApprovalEmail } from "@sharadox/platform-web-library/approval-email-read";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("asks the job's client to answer an approval online, and reminds them (which they may turn off)", async () => {
  const { server } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const approvalId = await createApproval(database, { jobId: job.jobId, title: "Linho Natural", kind: "material" });
  const { number } = await database
    .selectFrom("job")
    .select("number")
    .where("id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const message = {
    identifier: "approval-requested" as const,
    audience: "client" as const,
    subjectId: approvalId,
    jobId: job.jobId,
  };
  expect(await readApprovalEmail(server, database, message)).toEqual({
    identifier: "approval-requested",
    partyId: job.clientPartyId,
    locale: "pt",
    values: { number, title: "Linho Natural" },
    page: { path: `approval/${approvalId}`, link: { type: "approval", subjectId: approvalId } },
    optional: false,
  });
  expect(await readApprovalEmail(server, database, { ...message, identifier: "approval-reminder" })).toMatchObject({
    identifier: "approval-reminder",
    optional: true,
  });
  expect(
    await readApprovalEmail(server, database, { ...message, subjectId: "01900000-0000-7000-8000-000000000000" }),
  ).toBeNull();
});
