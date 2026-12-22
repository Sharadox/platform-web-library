import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { createParty } from "@sharadox/party-web-library/party-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { PlatformMessageIdentifier } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
let server: PlatformServer;
const { sender, messages } = createTestEmailSender();
beforeAll(async () => {
  platform = await createTestPlatformFlow();
  server = { ...platform.server, email: { sender, from: "communications@web.example.com" } };
});
afterAll(() => platform.close());

test("emails clients and referrers each message through its reader, and tells staff in their bell", async () => {
  const { database } = server;
  const send = createPlatformMessageSend(server);
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const partyId = await createParty(database, { name: "Rui", kind: "person", emails: ["rui@example.com"] });
  const client = (identifier: PlatformMessageIdentifier, subjectId: string) =>
    send({ identifier, audience: "client", subjectId, jobId: job.jobId }, database);
  await client("job-ready", job.jobId);
  await client("quotation-follow-up", job.quotationId);
  await client("your-work-is-here", partyId);
  expect(messages.map((message) => message.subject)).toEqual([
    expect.stringMatching(/^A Sua Encomenda Está Pronta · /),
    expect.stringMatching(/^Sobre o Seu Orçamento · /),
    "O Seu Trabalho Está Aqui",
  ]);
  // Nothing to send: no such thing.
  await client("payment-reminder", "01900000-0000-7000-8000-000000000000");
  expect(messages).toHaveLength(3);

  const applicationId = await readPlatformApplicationId(server);
  const { accountId } = await onAccountPath(database, async (account) => {
    const created = await createTestAccount(account, "boss");
    await joinTestApplication(account, { accountId: created.accountId, applicationId });
    await account
      .insertInto("account_role")
      .values({ account_id: created.accountId, role_id: platform.roleIds.administration! })
      .execute();
    return created;
  });
  await send({ identifier: "job-accepted", audience: "staff", subjectId: job.jobId, jobId: job.jobId }, database);
  const bell = await onAccountPath(database, (account) =>
    account.selectFrom("application_communication").select("id").where("account_id", "=", accountId).execute(),
  );
  expect(bell).toHaveLength(1);
  expect(messages.at(-1)!.to).toBe("boss@example.com");
});
