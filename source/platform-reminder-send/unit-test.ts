import { afterAll, beforeAll, expect, test } from "vitest";
import { deliverPlatformMessages } from "@sharadox/platform-web-library/platform-message-deliver";
import { createPlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-send";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("sends a due reminder as the client email of its identifier, once its transaction committed", async () => {
  const { sender, messages } = createTestEmailSender();
  const server = { ...platform.server, email: { sender, from: "communications@web.example.com" } };
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const send = createPlatformReminderSend();
  await send(
    { id: "r", identifier: "review-request", subjectId: job.jobId, dueAt: new Date(), state: "planned" },
    server.database as never,
  );
  // Without a review address there is nothing to send.
  expect(await deliverPlatformMessages(server)).toEqual({ sent: 1, failed: 0 });
  expect(messages).toEqual([]);
  await send(
    { id: "r", identifier: "quotation-expiring", subjectId: job.quotationId, dueAt: new Date(), state: "planned" },
    server.database as never,
  );
  expect(messages).toEqual([]);
  await deliverPlatformMessages(server);
  expect(messages.map((message) => message.subject)).toEqual([
    expect.stringMatching(/^O Seu Orçamento Expira em Breve/),
  ]);
});
