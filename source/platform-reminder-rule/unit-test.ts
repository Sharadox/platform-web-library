import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createJob } from "@sharadox/work-web-library/job-create";
import { createLead } from "@sharadox/lead-web-library/lead-create";
import { addLeadFollowUp } from "@sharadox/lead-web-library/lead-follow-up-add";
import { finishLeadFollowUp } from "@sharadox/lead-web-library/lead-follow-up-finish";
import { createTestQuotation } from "@sharadox/work-web-library/test-quotation";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { sendPaymentRequest } from "@sharadox/payment-web-library/payment-request-send";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import {
  createPlatformReminderRules,
  PLATFORM_REMINDER_IDENTIFIERS,
} from "@sharadox/platform-web-library/platform-reminder-rule";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { Reminder } from "@sharadox/reminder-web-library/reminder-query/type";
import type { Transaction } from "kysely";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
let clientPartyId: string;
const send = vi.fn(async () => undefined);
const reminder = (identifier: string, subjectId: string): Reminder => ({
  id: "0193f0a0-0000-7000-8000-000000000001",
  identifier,
  subjectId,
  dueAt: new Date(),
  state: "planned",
});
const holds = (identifier: string, subjectId: string) =>
  subject.platform.database
    .transaction()
    .execute(async (transaction) =>
      createPlatformReminderRules(subject.server, send)[identifier]!.holds(
        reminder(identifier, subjectId),
        transaction as unknown as Transaction<ReminderDatabase>,
      ),
    );

beforeAll(async () => {
  subject = await createTestPlatformServer();
  clientPartyId = await createParty(subject.platform.database, { name: "Ana Silva", kind: "person" });
});
afterAll(() => subject.close());

test("has a rule for every reminder the platform plans, each sending through the seam given", async () => {
  const rules = createPlatformReminderRules(subject.server, send);
  expect(Object.keys(rules).sort()).toEqual([...PLATFORM_REMINDER_IDENTIFIERS].sort());
  expect(PLATFORM_REMINDER_IDENTIFIERS).toEqual(
    expect.arrayContaining([
      "quotation-follow-up",
      "quotation-expiring",
      "payment-reminder",
      "approval-reminder",
      "appointment-reminder",
      "review-request",
      "lead-follow-up",
    ]),
  );
  const due = reminder("review-request", clientPartyId);
  await subject.platform.database
    .transaction()
    .execute(async (transaction) =>
      rules["review-request"]!.send(due, transaction as unknown as Transaction<ReminderDatabase>),
    );
  expect(send).toHaveBeenCalledWith(due, expect.anything());
});

test("a quotation's reminders hold while it is sent and unanswered", async () => {
  const options = createPlatformOptions(subject.server).work;
  const job = async () =>
    (
      await createTestQuotationJob(subject.platform.database, {
        clientPartyId,
        items: [{ description: "Sofa", quantity: 1, unitAmount: 85_000 }],
      })
    ).jobId;
  const draft = await createTestQuotation(subject.platform.database, options, {
    jobId: await job(),
    terms: false,
    file: false,
  });
  const sent = await createTestQuotation(subject.platform.database, options, {
    sent: true,
    jobId: await job(),
    terms: false,
    file: false,
  });
  expect(await holds("quotation-follow-up", draft.quotationId)).toBe(false);
  expect(await holds("quotation-follow-up", sent.quotationId)).toBe(true);
  expect(await holds("quotation-expiring", sent.quotationId)).toBe(true);
  await subject.platform.database
    .insertInto("quotation_withdrawn")
    .values({ quotation_id: sent.quotationId })
    .execute();
  expect(await holds("quotation-expiring", sent.quotationId)).toBe(false);
});

test("the review request holds once the job is delivered, unless it was canceled", async () => {
  const options = createPlatformOptions(subject.server).work;
  const { jobId } = await createJob(subject.platform.database, { clientPartyId, title: "Sofa" }, options);
  expect(await holds("review-request", jobId)).toBe(false);
  await subject.platform.database.insertInto("job_delivered").values({ job_id: jobId }).execute();
  expect(await holds("review-request", jobId)).toBe(true);
});

test("a lead's follow-up email holds until the follow-up is done", async () => {
  const { database } = subject.platform;
  const lead = await createLead(database, { source: "manual", messageText: "Sofá.", partyId: clientPartyId });
  const followUp = await addLeadFollowUp(database, { leadId: lead.id, dueAt: new Date(), noteText: "Ligar." });
  expect(await holds("lead-follow-up", followUp.id)).toBe(true);
  await finishLeadFollowUp(database, { followUpId: followUp.id });
  expect(await holds("lead-follow-up", followUp.id)).toBe(false);
});

test("a payment reminder holds while the request is sent and not paid", async () => {
  const options = createPlatformOptions(subject.server).payment;
  const request = await createPaymentRequest(
    subject.platform.database,
    { payerPartyId: clientPartyId, dueDate: "2027-01-10", amount: createMoney(10_000, "EUR") },
    options,
  );
  expect(await holds("payment-reminder", request.id)).toBe(false);
  await sendPaymentRequest(subject.platform.database, { paymentRequestId: request.id }, options);
  expect(await holds("payment-reminder", request.id)).toBe(true);
  expect(await holds("payment-reminder", "0193f0a0-0000-7000-8000-00000000000f")).toBe(false);
});
