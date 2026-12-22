import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import { createJob } from "@sharadox/work-web-library/job-create";
import { createTestQuotation } from "@sharadox/work-web-library/test-quotation";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { runPlatformHourly } from "@sharadox/platform-web-library/platform-hourly";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import { createPlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-send";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
/** A Wednesday at 11:00 in Lisbon: outside the example's quiet time. */
const NOON = new Date("2027-03-10T11:00:00Z");
/** A Sunday, a quiet day. */
const SUNDAY = new Date("2027-03-14T11:00:00Z");
let clock = NOON;

beforeAll(async () => {
  subject = await createTestPlatformServer();
  subject.server = { ...subject.server, now: () => clock };
});
afterAll(() => subject.close());

test("expires quotations past their last day, retries draft invoices and sends the due reminders", async () => {
  const { database } = subject.platform;
  const platformServer = subject.server;
  const options = createPlatformOptions(platformServer);
  const clientPartyId = await createParty(database, { name: "Ana Silva", kind: "person" });
  const { jobId: quotedJobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Sofa", quantity: 1, unitAmount: 85_000 }],
  });
  const { quotationId } = await createTestQuotation(
    database,
    { ...options.work, now: () => new Date("2027-01-04T10:00:00Z") },
    { jobId: quotedJobId, terms: false, file: false, sent: true, validityDays: 30 },
  );
  const { jobId } = await createJob(database, { clientPartyId, title: "Curtains" }, options.work);
  await database.insertInto("job_delivered").values({ job_id: jobId }).execute();
  const due = await planReminder(database, {
    identifier: "review-request",
    subjectId: jobId,
    dueAt: new Date("2027-03-09T10:00:00Z"),
  });
  const stale = await planReminder(database, {
    identifier: "quotation-follow-up",
    subjectId: quotationId,
    dueAt: new Date("2027-03-09T10:00:00Z"),
  });
  const send = vi.fn(async () => undefined);
  const message = vi.fn(async () => undefined);

  clock = SUNDAY;
  const quiet = await runPlatformHourly(platformServer, { send, message });
  expect(quiet.reminders.quiet).toBe(true);
  expect(quiet.expiredQuotations).toEqual([quotationId]);
  // The client hears it expired.
  expect(message).toHaveBeenCalledWith(
    { identifier: "quotation-expired", audience: "client", subjectId: quotationId, jobId: quotedJobId },
    expect.anything(),
  );
  expect(quiet.readyTasks).toEqual([]);

  clock = NOON;
  const run = await runPlatformHourly(platformServer, { send });
  expect(run.expiredQuotations).toEqual([]);
  expect(run.invoices).toEqual({ issued: 0, failed: 0 });
  expect(run.reminders).toMatchObject({ quiet: false, sent: [due.id], canceled: [stale.id] });
  expect(send).toHaveBeenCalledTimes(1);
});

test("sends the outbox last: what its steps wrote, and again what failed before", async () => {
  const { database } = subject.platform;
  const { sender, messages } = createTestEmailSender();
  let refuse = true;
  const server = {
    ...subject.server,
    email: {
      sender: {
        ...sender,
        send: (message: Parameters<typeof sender.send>[0]) =>
          refuse ? Promise.reject(new Error("down")) : sender.send(message),
      },
      from: "communications@web.example.com",
    },
  };
  const options = createPlatformOptions(server);
  const clientPartyId = await createParty(database, { name: "Rui", kind: "person", emails: ["rui@example.com"] });
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Chair", quantity: 1, unitAmount: 20_000 }],
  });
  await createTestQuotation(
    database,
    { ...options.work, now: () => new Date("2027-01-04T10:00:00Z") },
    { jobId, terms: false, file: false, sent: true, validityDays: 30 },
  );
  const failed = await runPlatformHourly(server, {
    send: createPlatformReminderSend(),
    message: createPlatformMessageSend(),
  });
  expect(failed.messages).toEqual({ sent: 0, failed: 1 });
  refuse = false;
  const sent = await runPlatformHourly(server, { send: createPlatformReminderSend() });
  expect(sent.messages).toEqual({ sent: 1, failed: 0 });
  expect(messages.map((message) => message.subject)).toEqual([expect.stringMatching(/Expir/)]);
});

test("uses the real clock unless told", async () => {
  const fresh = await createTestPlatformServer();
  const run = await runPlatformHourly(fresh.server, { send: async () => undefined });
  expect(run.expiredQuotations).toEqual([]);
  await fresh.close();
});

test("tells staff of the tasks that became ready since the last look, with `message`", async () => {
  const test_ = await createTestPlatformFlow({ now: () => NOON });
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const [deposit] = await listJobPaymentRequests(test_.server.database, job.jobId, test_.flow.options.payment);
  const unpaid = await runPlatformHourly(test_.server, { send: async () => undefined, message: async () => undefined });
  expect(unpaid.readyTasks).toEqual([]);
  // Paid where the flow doesn't hear it (a bank transfer recorded elsewhere): the hourly run finds the task ready.
  await recordPayment(
    test_.server.database,
    {
      payerPartyId: job.clientPartyId,
      amount: deposit!.request.owed,
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    { ...test_.flow.options.payment, onEvent: undefined },
  );
  const message = vi.fn(async () => undefined);
  expect((await runPlatformHourly(test_.server, { send: async () => undefined })).readyTasks).toEqual([]);
  const run = await runPlatformHourly(test_.server, { send: async () => undefined, message });
  expect(run.readyTasks).toEqual([job.taskIds[0]]);
  expect(message).toHaveBeenCalledWith(
    { identifier: "task-ready", audience: "staff", subjectId: job.taskIds[0], jobId: job.jobId },
    expect.anything(),
  );
  await test_.close();
});
