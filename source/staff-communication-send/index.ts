import { decryptEmailAddress } from "@sharadox/account-web-library/email-address-field";
import { sql, type Kysely } from "kysely";
import { readAccountLanguage } from "@sharadox/account-web-library/account-language";
import { createApplicationCommunication } from "@sharadox/account-web-library/communication";
import { isCommunicationEnabled } from "@sharadox/account-web-library/communication-disabled";
import { readAppointment } from "@sharadox/schedule-web-library/appointment-read";
import { createMoney } from "@sharadox/money-web-library/money";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { pickCompanyLocale } from "@sharadox/platform-web-library/company-locale-pick";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { staffCommunicationRoles } from "@sharadox/platform-web-library/staff-communication-role";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { writePlatformEmail } from "@sharadox/platform-web-library/platform-email-write";
import type { EmailValues, PlatformStaffIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The page each staff Communication opens. */
const PAGE: Readonly<Record<PlatformStaffIdentifier, string>> = {
  "job-accepted": "job",
  "slot-chosen": "schedule",
  "material-arrived": "feed",
  "invoice-failed": "finance",
  "invoice-queued": "finance#to-invoice",
  "dispute-opened": "finance",
  "lead-created": "lead",
  "approval-answered": "job",
  "task-ready": "feed",
  "party-link-ambiguous": "client",
};

/** The platform Roles (never `index`, every account's) a message concerns: a ready task's type's, else by Action. */
async function readRoleIds(server: PlatformServer, database: Kysely<PlatformDatabase>, message: PlatformMessage) {
  if (message.identifier === "task-ready") {
    const rows = await database
      .selectFrom("task")
      .innerJoin("task_type_role", "task_type_role.task_type_id", "task.task_type_id")
      .select("task_type_role.role_id")
      .where("task.id", "=", message.subjectId)
      .execute();
    return rows.map((row) => row.role_id);
  }
  const identifiers = staffCommunicationRoles(server.configuration)[message.identifier as PlatformStaffIdentifier];
  if (identifiers.length === 0) return [];
  const rows = await database
    .selectFrom("role_link")
    .select("role_id")
    .where("identifier", "in", identifiers)
    .execute();
  return rows.map((row) => row.role_id);
}

/** What the Communication's texts fill in: the job's number, a title, a chosen time. */
async function readValues(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  message: PlatformMessage,
  locale: string,
): Promise<Omit<EmailValues, "company">> {
  const job = message.jobId
    ? await database.selectFrom("job").select(["number", "title"]).where("id", "=", message.jobId).executeTakeFirst()
    : undefined;
  const values: Omit<EmailValues, "company"> = job ? { number: job.number } : {};
  if (message.identifier === "job-accepted" && job) values.title = job.title;
  if (message.identifier === "approval-answered") {
    const approval = await database
      .selectFrom("approval")
      .select("title")
      .where("id", "=", message.subjectId)
      .executeTakeFirstOrThrow();
    values.title = approval.title;
  }
  if (message.identifier === "dispute-opened") {
    const dispute = await database
      .selectFrom("dispute")
      .select("amount")
      .where("id", "=", message.subjectId)
      .executeTakeFirst();
    if (dispute) {
      const { currency, timeZone } = server.configuration.company;
      values.amount = createEmailFormat(locale, timeZone).money(createMoney(Number(dispute.amount), currency));
    }
  }
  if (message.identifier === "lead-created") {
    const party = await database
      .selectFrom("lead_party")
      .innerJoin("party", "party.id", "lead_party.party_id")
      .select("party.name")
      .where("lead_party.lead_id", "=", message.subjectId)
      .executeTakeFirst();
    if (party) values.name = party.name;
  }
  if (message.identifier === "slot-chosen") {
    const appointment = (await readAppointment(database, message.subjectId))!;
    const format = createEmailFormat(locale, server.configuration.company.timeZone);
    values.date = format.day(appointment.startsAt);
    values.time = format.time(appointment.startsAt);
  }
  return values;
}

/**
 * Tells staff what happened (a `PlatformStaffIdentifier`): every account holding one of the platform Roles it concerns
 * (a ready task's type's Roles; otherwise the Roles whose Actions it is about, as `STAFF_COMMUNICATION_ACCESS` declares) gets it in its bell
 * in the platform's Application (`createApplicationCommunication`, which keeps it out where the account turned it off),
 * and by email at each of its Contacts where it didn't turn it off, in its language, leading to the page it concerns.
 * Answers how many accounts were told.
 *
 * @example
 * await sendStaffCommunication(server, transaction, { identifier: "task-ready", audience: "staff", subjectId: taskId, jobId });
 */
export async function sendStaffCommunication(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  message: PlatformMessage,
): Promise<number> {
  const identifier = message.identifier as PlatformStaffIdentifier;
  const roleIds = await readRoleIds(server, database, message);
  if (roleIds.length === 0) return 0;
  const accounts = await database
    .selectFrom(sql<{ account_id: string; role_id: string }>`account.account_role`.as("account_role"))
    .select("account_role.account_id")
    .distinct()
    .where("account_role.role_id", "in", roleIds)
    .orderBy("account_role.account_id")
    .execute();
  const applicationId = await readPlatformApplicationId({ ...server, database });
  const now = server.now?.() ?? new Date();
  const { configuration } = server;
  for (const { account_id: accountId } of accounts) {
    await onAccountPath(database, (account) =>
      createApplicationCommunication(account, { accountId, applicationId, identifier, now: now.getTime() }),
    );
    if (!server.email) continue;
    const { email } = server;
    const contacts = await onAccountPath(database, async (account) => {
      const { rows: stored } = await sql<{ contact_id: string; address_ciphertext: string }>`
        select account_contact.contact_id, email.address_ciphertext
        from account_contact join email on email.contact_id = account_contact.contact_id
        where account_contact.account_id = ${accountId}
        order by email.id
      `.execute(account);
      // Emails are stored encrypted (the database can't sort them): opened with the account server's keys, in the
      // order they were added, as the account system sends its own Communications.
      const opened = await Promise.all(
        stored.map(async (row) => ({
          contact_id: row.contact_id,
          address: await decryptEmailAddress(server.account.keyring, row.address_ciphertext),
        })),
      );
      const enabled = [];
      for (const row of opened)
        if (
          await isCommunicationEnabled(account, { accountId, identifier, type: "contact", contactId: row.contact_id })
        )
          enabled.push(row.address);
      const language = (await readAccountLanguage({ ...server.account, database: account }, { accountId })).chosen;
      return { addresses: enabled, locale: pickCompanyLocale(configuration.company.locales, language) };
    });
    if (contacts.addresses.length === 0) continue;
    const { locale } = contacts;
    const values = await readValues(server, database, message, locale);
    const page = PAGE[identifier];
    const path = page === "job" && values.number ? `job/${values.number}` : page;
    const written = writePlatformEmail(configuration, {
      identifier,
      locale,
      values,
      address: `${server.siteAddress}/${locale}/${path}`,
    });
    for (const address of contacts.addresses)
      await email.sender.send({
        from: { name: configuration.company.name, address: email.from },
        to: address,
        subject: written.subject,
        html: written.html,
        text: written.text,
        inlineImages: written.inlineImages,
      });
  }
  return accounts.length;
}
