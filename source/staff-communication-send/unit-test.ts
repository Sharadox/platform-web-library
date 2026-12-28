import { sql } from "kysely";
import { afterAll, beforeAll, expect, test } from "vitest";
import { disableCommunication } from "@sharadox/account-web-library/communication-disabled";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { createApproval } from "@sharadox/work-web-library/approval-create";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { createLead } from "@sharadox/lead-web-library/lead-create";
import { createParty } from "@sharadox/party-web-library/party-create";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { sendStaffCommunication } from "@sharadox/platform-web-library/staff-communication-send";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import {
  createTestAcceptedJob,
  createTestAddress,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
let server: PlatformServer;
let applicationId: string;
const { sender, messages } = createTestEmailSender();

/** A staff account with Roles of the platform, its Application Account there, and its email. */
async function staff(identifier: string, roles: string[], language?: string) {
  const { database } = platform.server;
  return onAccountPath(database, async (account) => {
    const { accountId, contactId } = await createTestAccount(account, identifier);
    await joinTestApplication(account, { accountId, applicationId });
    for (const role of roles)
      await account
        .insertInto("account_role")
        .values({ account_id: accountId, role_id: platform.roleIds[role]! })
        .execute();
    if (language)
      await sql`update account_language set language_id = (select id from language where identifier = ${language})
        where account_id = ${accountId}`.execute(account);
    return { accountId, contactId };
  });
}

const bell = (accountId: string) =>
  onAccountPath(platform.server.database, (account) =>
    account
      .selectFrom("application_communication")
      .innerJoin("communication", "communication.id", "application_communication.communication_id")
      .select(["communication.identifier"])
      .where("application_communication.account_id", "=", accountId)
      .execute(),
  );

beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2027-01-01T10:00:00Z") });
  server = { ...platform.server, email: { sender, from: "communications@web.example.com" } };
  applicationId = await readPlatformApplicationId(server);
});
afterAll(() => platform.close());

test("tells the Roles a message concerns, in their bell and by email where they keep it on", async () => {
  const { database } = server;
  const owner = await staff("boss", ["administration"], "pt");
  const fitter = await staff("fitter", ["installer"], "en");
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const { number } = await database
    .selectFrom("job")
    .select("number")
    .where("id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const before = messages.length;
  expect(
    await sendStaffCommunication(server, database, {
      identifier: "job-accepted",
      audience: "staff",
      subjectId: job.jobId,
      jobId: job.jobId,
    }),
  ).toBe(1);
  expect(await bell(owner.accountId)).toEqual([{ identifier: "job-accepted" }]);
  expect(await bell(fitter.accountId)).toEqual([]);
  const email = messages.at(-1)!;
  expect(messages.length).toBe(before + 1);
  expect(email).toMatchObject({ to: "boss@example.com", subject: `Trabalho Aceite · ${number}` });
  expect(email.text).toContain(`Abrir o Trabalho: https://platform.example.com/pt/job/${number}`);

  const appointment = await createAppointment(
    database,
    {
      addressId: await createTestAddress(platform),
      startsAt: new Date("2027-01-12T10:00:00Z"),
      endsAt: new Date("2027-01-12T12:00:00Z"),
    },
    { ...platform.flow.options.schedule, onEvent: undefined },
  );
  await sendStaffCommunication(server, database, {
    identifier: "slot-chosen",
    audience: "staff",
    subjectId: appointment.id,
    jobId: job.jobId,
  });
  expect(await bell(fitter.accountId)).toEqual([{ identifier: "slot-chosen" }]);
  expect(messages.at(-1)!).toMatchObject({ to: "fitter@example.com", subject: `Time Chosen · ${number}` });
  expect(messages.at(-1)!.text).toContain("chose 12/01/2027 at 10:00");

  // Turned off by email: the bell still shows it.
  const approvalId = await createApproval(database, { jobId: job.jobId, title: "Linho", kind: "material" });
  const approverRole = {
    ...server.configuration.roles[0]!,
    actions: { ...server.configuration.roles[0]!.actions, approval: ["write" as const] },
  };
  const approving = {
    ...server,
    configuration: { ...server.configuration, roles: [approverRole, ...server.configuration.roles.slice(1)] },
  };
  await sendStaffCommunication(approving, database, {
    identifier: "approval-answered",
    audience: "staff",
    subjectId: approvalId,
    jobId: job.jobId,
  });
  expect(messages.at(-1)!.text).toContain('Um cliente respondeu a uma aprovação: "Linho".');
  await onAccountPath(database, (account) =>
    disableCommunication(account, {
      accountId: owner.accountId,
      identifier: "approval-answered",
      type: "contact",
      contactId: owner.contactId,
    }),
  );
  const count = messages.length;
  const answered = {
    identifier: "approval-answered",
    audience: "staff",
    subjectId: approvalId,
    jobId: job.jobId,
  } as const;
  expect(await sendStaffCommunication(approving, database, answered)).toBe(1);
  expect(messages.length).toBe(count);
  expect((await bell(owner.accountId)).map((entry) => entry.identifier)).toContain("approval-answered");
});

test("tells a ready task's Roles, and nobody when no Role is concerned or nobody holds it", async () => {
  const { database } = server;
  const cutter = await staff("cutter", ["workshop"]);
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const { email, now, ...silent } = server;
  void email;
  void now;
  expect(
    await sendStaffCommunication(silent, database, {
      identifier: "task-ready",
      audience: "staff",
      subjectId: job.taskIds[0]!,
      jobId: job.jobId,
    }),
  ).toBe(1);
  expect(await bell(cutter.accountId)).toEqual([{ identifier: "task-ready" }]);
  for (const identifier of ["invoice-failed", "material-arrived", "party-link-ambiguous"] as const)
    expect(
      await sendStaffCommunication(server, database, {
        identifier,
        audience: "staff",
        subjectId: job.jobId,
        jobId: null,
      }),
    ).toBe(identifier === "party-link-ambiguous" ? 1 : 0);
});

test("tells Finance of a dispute with its amount, and the Roles of leads of a new lead by its name", async () => {
  const { database } = server;
  await staff("cashier", ["administration"], "en");
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const payment = await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: { amount: 4_000, currency: "EUR" },
      method: "cash",
      reference: "D-1",
      paymentRequestIds: [],
    },
    { ...platform.flow.options.payment, onEvent: undefined },
  );
  const { id: disputeId } = await database
    .insertInto("dispute")
    .values({ payment_id: payment.id, stripe_dispute_id: "dp_test_1", amount: 4_000 })
    .returning("id")
    .executeTakeFirstOrThrow();
  for (const subjectId of [disputeId, job.jobId])
    await sendStaffCommunication(server, database, {
      identifier: "dispute-opened",
      audience: "staff",
      subjectId,
      jobId: null,
    });
  const toCashier = (subject: string) =>
    messages.filter((message) => message.to === "cashier@example.com" && message.subject === subject);
  const [known, unknown] = toCashier("Payment Disputed");
  expect(known!.text).toContain("disputed a payment of €40.00 with their bank");
  expect(known!.text).toContain("Open Finance: https://platform.example.com/en/finance");
  expect(unknown!.text).toContain("A client disputed a payment with their bank");

  const leadRole = {
    ...server.configuration.roles[0]!,
    actions: { ...server.configuration.roles[0]!.actions, lead: ["write" as const] },
  };
  const leading = {
    ...server,
    configuration: { ...server.configuration, roles: [leadRole, ...server.configuration.roles.slice(1)] },
  };
  const partyId = await createParty(database, { name: "Rita Gomes", kind: "person" });
  const named = await createLead(database, { source: "contact-form", messageText: "Sofá.", partyId });
  const anonymous = await createLead(database, { source: "manual", messageText: "Cadeiras." });
  for (const lead of [named, anonymous])
    await sendStaffCommunication(leading, database, {
      identifier: "lead-created",
      audience: "staff",
      subjectId: lead.id,
      jobId: null,
    });
  const [first, second] = toCashier("New Lead");
  expect(first!.text).toContain("Rita Gomes asked about our work.");
  expect(first!.text).toContain("Open the Leads: https://platform.example.com/en/lead");
  expect(second!.text).toContain("Someone asked about our work.");
});
