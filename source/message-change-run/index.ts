import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { cancelReminders } from "@sharadox/reminder-web-library/reminder-cancel";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";
import { addDays } from "@sharadox/time-web-library/day-add";
import { zonedTime } from "@sharadox/time-web-library/zoned-time";
import { attachQuotationFile } from "@sharadox/work-web-library/quotation-file-attach";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { PLATFORM_REMINDERS } from "@sharadox/platform-web-library/flow-hooks";
import { renderQuotationPdf } from "@sharadox/platform-web-library/quotation-pdf-render";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";

type Database = Kysely<PlatformDatabase>;
type Flow = Pick<PlatformFlow, "server" | "options" | "send">;

/** The operations whose change the platform tells someone about, and plans reminders for. */
export const MESSAGE_CHANGES: readonly string[] = [
  "quotation-send",
  "approval-send",
  "approval-approve",
  "approval-reject",
  "lead-create",
  "lead-follow-up-add",
];

const APPROVAL_REMINDER = "approval-reminder";

/** The email a lead's follow-up sends its Party when it comes due (planned by `lead-follow-up-add`). */
const LEAD_FOLLOW_UP = "lead-follow-up";

/** Plans a reminder of `subjectId` on each of `days` (a day, `YYYY-MM-DD`) at the start of the working day. */
async function planOn(database: Database, flow: Flow, identifier: string, subjectId: string, days: string[]) {
  const { scheduling, company } = flow.server.configuration;
  for (const day of days)
    await planReminder(
      database as unknown as Kysely<ReminderDatabase>,
      { identifier, subjectId, dueAt: zonedTime(day, scheduling.hours[0], company.timeZone) },
      { quietTime: flow.options.quietTime },
    );
}

/** Before a quotation is sent: its PDF rendered (in its terms' language), kept, and attached, once. */
async function attachQuotationPdf(database: Database, flow: Flow, quotationId: string) {
  const quotation = await database
    .selectFrom("quotation")
    .leftJoin("quotation_file", "quotation_file.quotation_id", "quotation.id")
    .select((expression) => [
      "quotation.job_id",
      "quotation_file.file_id",
      sql<string>`to_char(${expression.ref("quotation.valid_until")}, 'YYYY-MM-DD')`.as("valid_until"),
    ])
    .where("quotation.id", "=", quotationId)
    .executeTakeFirst();
  if (!quotation || quotation.file_id) return quotation;
  const rendered = (await renderQuotationPdf(flow.server, quotationId, database))!;
  const stored = await storeDocumentFile(flow.server, database, { thing: "quotation", ...rendered });
  await attachQuotationFile(database as never, { quotationId, ...stored });
  return quotation;
}

/**
 * Runs an operation (`run`, in one transaction) and tells of its change (P3's part of the flow, beside
 * `runWorkChange`): `quotation-send` renders, keeps and attaches the quotation's PDF before sending it, then plans its
 * follow-ups (`quotation.followUpDays` after today) and its expiry warning (`expiringDaysBefore` its last day; none
 * past its last day or before today), ends the reminders of the version it replaced, and sends `quotation-sent`;
 * `approval-send` sends `approval-requested` and plans its reminders (`reminders.approvalDays`); `approval-approve` and
 * `approval-reject` end them and tell staff (`approval-answered`); `lead-create` tells staff (`lead-created`), and
 * `lead-follow-up-add` plans the follow-up's email to the lead's Party when it comes due (`lead-follow-up`, through
 * the reminder engine: not sent once the follow-up is done, as quoting or losing the lead does). Every other operation
 * runs as it is.
 *
 * @example
 * await runMessageChange(database, flow, "quotation-send", { quotationId }, (transaction) => sendQuotation(transaction, quotationId, options));
 */
export function runMessageChange<Result>(
  database: Database,
  flow: Flow,
  name: string,
  input: unknown,
  run: (transaction: Database) => Promise<Result>,
): Promise<Result> {
  if (!MESSAGE_CHANGES.includes(name)) return run(database);
  const fields = input as Record<string, string>;
  return inTransaction(database, async (transaction) => {
    const today = readPlatformToday(flow.server);
    const { configuration } = flow.server;
    if (name === "lead-create") {
      const result = await run(transaction);
      const { id } = result as { id: string };
      await flow.send({ identifier: "lead-created", audience: "staff", subjectId: id, jobId: null }, transaction);
      return result;
    }
    if (name === "lead-follow-up-add") {
      const result = await run(transaction);
      const { id, dueAt } = result as { id: string; dueAt: Date };
      await planReminder(
        transaction as unknown as Kysely<ReminderDatabase>,
        { identifier: LEAD_FOLLOW_UP, subjectId: id, dueAt },
        { quietTime: flow.options.quietTime },
      );
      return result;
    }
    if (name === "quotation-send") {
      const quotationId = fields.quotationId!;
      const quotation = await attachQuotationPdf(transaction, flow, quotationId);
      const result = await run(transaction);
      const { withdrawnQuotationId } = result as { withdrawnQuotationId: string | null };
      const reminders = transaction as unknown as Kysely<ReminderDatabase>;
      if (withdrawnQuotationId)
        await cancelReminders(reminders, {
          subjectId: withdrawnQuotationId,
          identifiers: PLATFORM_REMINDERS.quotation,
        });
      const lastDay = quotation!.valid_until;
      const { followUpDays, expiringDaysBefore } = configuration.quotation;
      const within = (day: string) => day > today && day <= lastDay;
      await planOn(
        transaction,
        flow,
        "quotation-follow-up",
        quotationId,
        followUpDays.map((days) => addDays(today, days)).filter(within),
      );
      await planOn(
        transaction,
        flow,
        "quotation-expiring",
        quotationId,
        [addDays(lastDay, -expiringDaysBefore)].filter(within),
      );
      await flow.send(
        { identifier: "quotation-sent", audience: "client", subjectId: quotationId, jobId: quotation!.job_id },
        transaction,
      );
      return result;
    }
    const approvalId = fields.approvalId!;
    const result = await run(transaction);
    const { job_id: jobId } = await transaction
      .selectFrom("approval")
      .select("job_id")
      .where("id", "=", approvalId)
      .executeTakeFirstOrThrow();
    if (name === "approval-send") {
      await planOn(
        transaction,
        flow,
        APPROVAL_REMINDER,
        approvalId,
        configuration.reminders.approvalDays.map((days) => addDays(today, days)),
      );
      await flow.send(
        { identifier: "approval-requested", audience: "client", subjectId: approvalId, jobId },
        transaction,
      );
      return result;
    }
    await cancelReminders(transaction as unknown as Kysely<ReminderDatabase>, {
      subjectId: approvalId,
      identifiers: [APPROVAL_REMINDER],
    });
    await flow.send({ identifier: "approval-answered", audience: "staff", subjectId: approvalId, jobId }, transaction);
    return result;
  });
}
