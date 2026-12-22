import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("writes each message to the outbox with its change, and a change rolled back leaves none", async () => {
  const { database } = platform.server;
  const send = createPlatformMessageSend();
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const before = await database.selectFrom("message").select("id").execute();
  await inTransaction(database, (transaction) =>
    send({ identifier: "job-ready", audience: "client", subjectId: job.jobId, jobId: job.jobId }, transaction),
  );
  // Given no transaction, it makes one: its rows are written together.
  await send({ identifier: "material-arrived", audience: "staff", subjectId: job.jobId, jobId: null }, database);
  await inTransaction(database, async (transaction) => {
    await send(
      { identifier: "commission-earned", audience: "referrer", subjectId: job.jobId, jobId: null },
      transaction,
    );
    throw new Error("rolled back");
  }).catch(() => undefined);
  const rows = await database
    .selectFrom("message")
    .leftJoin("message_job", "message_job.message_id", "message.id")
    .leftJoin("message_staff", "message_staff.message_id", "message.id")
    .leftJoin("message_sent", "message_sent.message_id", "message.id")
    .select(["message.identifier", "message_job.job_id", "message_staff.id as staff", "message_sent.id as sent"])
    .where(
      "message.id",
      "not in",
      before.length > 0 ? before.map((row) => row.id) : ["00000000-0000-7000-8000-000000000000"],
    )
    .orderBy("message.id")
    .execute();
  expect(rows).toEqual([
    { identifier: "job-ready", job_id: job.jobId, staff: null, sent: null },
    { identifier: "material-arrived", job_id: null, staff: expect.any(String), sent: null },
  ]);
});
