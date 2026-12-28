import { afterAll, beforeAll, expect, test } from "vitest";
import { approveApproval } from "@sharadox/work-web-library/approval-approve";
import { createApproval } from "@sharadox/work-web-library/approval-create";
import { rejectApproval } from "@sharadox/work-web-library/approval-reject";
import { sendApproval } from "@sharadox/work-web-library/approval-send";
import { attachQuotationFile } from "@sharadox/work-web-library/quotation-file-attach";
import { freezeQuotation } from "@sharadox/work-web-library/quotation-freeze";
import { readQuotation } from "@sharadox/work-web-library/quotation-read";
import { sendQuotation } from "@sharadox/work-web-library/quotation-send";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createLead } from "@sharadox/lead-web-library/lead-create";
import { addLeadFollowUp } from "@sharadox/lead-web-library/lead-follow-up-add";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { renderQuotationPdf } from "@sharadox/platform-web-library/quotation-pdf-render";
import { MESSAGE_CHANGES, runMessageChange } from "@sharadox/platform-web-library/message-change-run";
import { prepareTermsVersions } from "@sharadox/platform-web-library/terms-version-prepare";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { Kysely } from "kysely";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

const NOW = new Date("2027-01-04T10:00:00Z");
let platform: TestPlatformFlow;
let termsVersionIds: Record<string, string>;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => NOW });
  termsVersionIds = await prepareTermsVersions(platform.server);
});
afterAll(() => platform.close());

const planned = (database: Kysely<PlatformDatabase>, subjectId: string) =>
  database
    .selectFrom("reminder")
    .select(["identifier", "due_at"])
    .where("subject_id", "=", subjectId)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom("reminder_canceled").select("id").whereRef("reminder_canceled.reminder_id", "=", "reminder.id"),
        ),
      ),
    )
    .orderBy("due_at")
    .execute();

async function draftQuotation(validityDays = 30) {
  const { database } = platform.server;
  const clientPartyId = await createParty(database, { name: "Ana", kind: "person", emails: ["ana@example.com"] });
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Cortinados", quantity: 1, unitAmount: 45_125 }],
  });
  const { quotationId } = await freezeQuotation(
    database,
    { jobId, validityDays, termsVersionId: termsVersionIds.pt! },
    platform.flow.options.work,
  );
  return { quotationId, jobId };
}

test("sending a quotation renders and keeps its PDF first, then plans its follow-ups and expiry and says it", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const { quotationId, jobId } = await draftQuotation();
  const count = platform.messages.length;
  await runMessageChange(database, flow, "quotation-send", { quotationId }, (transaction) =>
    sendQuotation(transaction, quotationId, flow.options.work),
  );
  const quotation = (await readQuotation(database, quotationId, { currency: "EUR" }))!;
  expect(quotation.state).toBe("sent");
  expect(quotation.file).toEqual({ fileId: expect.any(String), sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
  expect(platform.messages.slice(count)).toEqual([
    { identifier: "quotation-sent", audience: "client", subjectId: quotationId, jobId },
  ]);
  // Follow-ups 3 and 10 days on, and the expiry warning 3 days before its last day (2027-02-03), at 09:00 Lisbon.
  expect(await planned(database, quotationId)).toEqual([
    { identifier: "quotation-follow-up", due_at: new Date("2027-01-07T09:00:00Z") },
    { identifier: "quotation-follow-up", due_at: new Date("2027-01-14T09:00:00Z") },
    // 2027-01-31 is a Sunday, a quiet day: Monday.
    { identifier: "quotation-expiring", due_at: new Date("2027-02-01T09:00:00Z") },
  ]);

  // A new version replaces it: the old one's reminders end; a short validity plans no follow-up past its end.
  const { quotationId: next } = await freezeQuotation(
    database,
    { jobId, validityDays: 2, termsVersionId: termsVersionIds.pt! },
    flow.options.work,
  );
  await runMessageChange(database, flow, "quotation-send", { quotationId: next }, (transaction) =>
    sendQuotation(transaction, next, flow.options.work),
  );
  expect(await planned(database, quotationId)).toEqual([]);
  expect(await planned(database, next)).toEqual([]);
});

test("sending an approval asks the client and plans its reminders; answering it tells staff and ends them", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const answer = async (approve: boolean) => {
    const approvalId = await createApproval(database, { jobId: job.jobId, title: "Linho", kind: "material" });
    await runMessageChange(database, flow, "approval-send", { approvalId }, (transaction) =>
      sendApproval(transaction, approvalId),
    );
    expect(await planned(database, approvalId)).toEqual([
      { identifier: "approval-reminder", due_at: new Date("2027-01-06T09:00:00Z") },
      { identifier: "approval-reminder", due_at: new Date("2027-01-09T09:00:00Z") },
    ]);
    const count = platform.messages.length;
    await runMessageChange(
      database,
      flow,
      approve ? "approval-approve" : "approval-reject",
      { approvalId },
      (transaction) =>
        approve
          ? approveApproval(
              transaction,
              {
                approvalId,
                accountId: platform.ownerAccountId,
                person: { name: "Eva", identifier: "eva", email: "eva@example.com" },
                ipAddress: "192.0.2.1",
                userAgent: "test",
              },
              flow.options.workOperations,
            )
          : rejectApproval(transaction, { approvalId, comment: "Outra cor." }),
    );
    expect(platform.messages.slice(count)).toEqual([
      { identifier: "approval-answered", audience: "staff", subjectId: approvalId, jobId: job.jobId },
    ]);
    expect(await planned(database, approvalId)).toEqual([]);
    return approvalId;
  };
  await answer(true);
  await answer(false);
});

test("keeps a PDF attached before, and lets the operation refuse a quotation that isn't there", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const { quotationId } = await draftQuotation();
  const rendered = (await renderQuotationPdf(server, quotationId))!;
  const stored = await storeDocumentFile(server, database, { thing: "quotation", ...rendered });
  await attachQuotationFile(database, { quotationId, ...stored });
  await runMessageChange(database, flow, "quotation-send", { quotationId }, (transaction) =>
    sendQuotation(transaction, quotationId, flow.options.work),
  );
  expect((await readQuotation(database, quotationId, { currency: "EUR" }))!.file!.fileId).toBe(stored.fileId);
  const missing = "01900000-0000-7000-8000-000000000000";
  await expect(
    runMessageChange(database, flow, "quotation-send", { quotationId: missing }, (transaction) =>
      sendQuotation(transaction, missing, flow.options.work),
    ),
  ).rejects.toThrow();
});

test("runs every other operation as it is", async () => {
  expect(MESSAGE_CHANGES).toEqual([
    "quotation-send",
    "approval-send",
    "approval-approve",
    "approval-reject",
    "lead-create",
    "lead-follow-up-add",
  ]);
  expect(await runMessageChange(platform.server.database, platform.flow, "job-read", {}, async () => "read")).toBe(
    "read",
  );
});

test("a new lead tells staff, and a follow-up plans its email to the lead for when it comes due", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const count = platform.messages.length;
  const lead = await runMessageChange(database, flow, "lead-create", {}, (transaction) =>
    createLead(transaction, { source: "contact-form", messageText: "Cortinados para a sala." }),
  );
  expect(platform.messages.slice(count)).toEqual([
    { identifier: "lead-created", audience: "staff", subjectId: lead.id, jobId: null },
  ]);
  // On a Wednesday morning, outside the quiet time.
  const dueAt = new Date("2027-01-13T10:30:00Z");
  const followUp = await runMessageChange(database, flow, "lead-follow-up-add", {}, (transaction) =>
    addLeadFollowUp(transaction, { leadId: lead.id, dueAt, noteText: "Ligar." }),
  );
  expect(await planned(database, followUp.id)).toEqual([{ identifier: "lead-follow-up", due_at: dueAt }]);
  expect(platform.messages).toHaveLength(count + 1);
});
