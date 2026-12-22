import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import {
  deliverPlatformMessages,
  MESSAGE_ATTEMPTS,
  sendPlatformMessage,
} from "@sharadox/platform-web-library/platform-message-deliver";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import {
  acceptTestJob,
  createTestAcceptedJob,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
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

test("emails clients and referrers each message through its reader once it is delivered, and tells staff in their bell", async () => {
  const { database } = server;
  const write = createPlatformMessageSend();
  const send: typeof write = async (message, transaction) => {
    await write(message, transaction);
    expect(messages).toHaveLength(sentBefore);
    expect(await deliverPlatformMessages(server)).toEqual({ sent: 1, failed: 0 });
    sentBefore = messages.length;
  };
  let sentBefore = 0;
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
  // Nothing to send: no such thing. It counts as sent, and goes no more.
  await client("payment-reminder", "01900000-0000-7000-8000-000000000000");
  expect(messages).toHaveLength(3);
  expect(await deliverPlatformMessages(server, { retry: true })).toEqual({ sent: 0, failed: 0 });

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

test("sends a message once: a failure is kept and tried again by the retries, until it has failed too often", async () => {
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  let failing = 0;
  const failingSender = {
    ...sender,
    send: async (message: Parameters<typeof sender.send>[0]) => {
      if (failing > 0) {
        failing--;
        throw [new Error(""), "refused", new Error("unavailable")][Math.min(failing, 2)];
      }
      return sender.send(message);
    },
  };
  const failingServer = { ...server, email: { sender: failingSender, from: "communications@web.example.com" } };
  const write = createPlatformMessageSend();
  const ready = () =>
    write({ identifier: "job-ready", audience: "client", subjectId: job.jobId, jobId: job.jobId }, server.database);
  const count = messages.length;

  failing = 3;
  await ready();
  expect(await deliverPlatformMessages(failingServer)).toEqual({ sent: 0, failed: 1 });
  expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 0, failed: 1 });
  // Tried once, it waits for the retries.
  expect(await deliverPlatformMessages(failingServer)).toEqual({ sent: 0, failed: 0 });
  expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 0, failed: 1 });
  expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 1, failed: 0 });
  expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 0, failed: 0 });
  expect(messages).toHaveLength(count + 1);
  const failures = await server.database.selectFrom("message_send_failed").select("error_text").orderBy("id").execute();
  expect(failures.map((failure) => failure.error_text)).toEqual(["unavailable", "refused", "unknown"]);

  failing = MESSAGE_ATTEMPTS + 1;
  await ready();
  for (let attempt = 0; attempt < MESSAGE_ATTEMPTS; attempt++)
    expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 0, failed: 1 });
  expect(await deliverPlatformMessages(failingServer, { retry: true })).toEqual({ sent: 0, failed: 0 });
  expect(messages).toHaveLength(count + 1);
});

test("a message sent or gone between the list and its turn isn't sent", async () => {
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const write = createPlatformMessageSend();
  const ids: string[] = [];
  for (const identifier of ["job-ready", "job-delivered", "job-ready"] as const) {
    await write({ identifier, audience: "client", subjectId: job.jobId, jobId: job.jobId }, server.database);
    const { id } = await server.database
      .selectFrom("message")
      .select("id")
      .orderBy("id", "desc")
      .executeTakeFirstOrThrow();
    ids.push(id);
  }
  const count = messages.length;
  // While the first is sent, another delivery sends the second and the third goes; both wait for the first's
  // transaction, then come before the next turn.
  let others: Promise<unknown>[] | undefined;
  const busySender = {
    ...sender,
    send: async (message: Parameters<typeof sender.send>[0]) => {
      others ??= [
        server.database.insertInto("message_sent").values({ message_id: ids[1]! }).execute(),
        server.database.deleteFrom("message").where("id", "=", ids[2]!).execute(),
      ];
      return sender.send(message);
    },
  };
  expect(await deliverPlatformMessages({ ...server, email: { sender: busySender, from: "a@example.com" } })).toEqual({
    sent: 1,
    failed: 0,
  });
  await Promise.all(others!);
  expect(messages).toHaveLength(count + 1);
  // Sent directly, a message isn't recorded: only the outbox's delivery records it.
  await sendPlatformMessage(server, server.database, {
    identifier: "job-delivered",
    audience: "client",
    subjectId: job.jobId,
    jobId: job.jobId,
  });
  expect(messages).toHaveLength(count + 2);
});

test("issues a payment's invoice-receipt before its email and attaches it, waiting while the provider makes the PDF", async () => {
  const provider = createMemoryInvoicingProvider({ pdfPending: MESSAGE_ATTEMPTS });
  const slow = { ...server, invoicingProvider: provider };
  const paid = async (on: PlatformServer = slow) => {
    const flow = createPlatformFlow(on, { send: createPlatformMessageSend() });
    const job = await acceptTestJob(platform, [{ itemType: "cushion", quantity: 1, unitAmount: 10_000 }], { flow });
    const [deposit] = await listJobPaymentRequests(on.database, job.jobId, flow.options.payment);
    await recordPayment(
      on.database,
      {
        payerPartyId: job.clientPartyId,
        amount: deposit!.request.owed,
        method: "cash",
        reference: `R-${deposit!.request.number}`,
        paymentRequestIds: [deposit!.request.id],
      },
      flow.options.payment,
    );
  };
  await deliverPlatformMessages(slow, { retry: true });
  const count = messages.length;
  await paid();
  // The PDF still being made: it waits, then goes without it on its last attempt.
  // The payment's other messages go; its receipt waits.
  expect(await deliverPlatformMessages(slow)).toMatchObject({ failed: 1 });
  for (let attempt = 1; attempt < MESSAGE_ATTEMPTS - 1; attempt++)
    expect(await deliverPlatformMessages(slow, { retry: true })).toEqual({ sent: 0, failed: 1 });
  expect(await deliverPlatformMessages(slow, { retry: true })).toEqual({ sent: 1, failed: 0 });
  expect(messages.length).toBeGreaterThan(count);
  expect(messages.at(-1)!.attachments ?? []).toEqual([]);
  const failures = await slow.database
    .selectFrom("message_send_failed")
    .select("error_text")
    .orderBy("id", "desc")
    .limit(1)
    .execute();
  expect(failures[0]!.error_text).toBe("wait: pdf-pending");

  // A PDF made after one wait goes with the email's next attempt.
  const quicker = { ...slow, invoicingProvider: createMemoryInvoicingProvider({ pdfPending: 1 }) };
  await paid(quicker);
  expect(await deliverPlatformMessages(quicker)).toMatchObject({ failed: 1 });
  expect(await deliverPlatformMessages(quicker, { retry: true })).toEqual({ sent: 1, failed: 0 });
  expect(messages.at(-1)!.attachments).toEqual([
    expect.objectContaining({ filename: expect.stringMatching(/^Fatura-Recibo FR M-\d+\.pdf$/) }),
  ]);
});
