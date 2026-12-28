import { sql, type Kysely } from "kysely";
import { readPaymentRequest } from "@sharadox/payment-web-library/payment-request-read";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { ReminderRule } from "@sharadox/reminder-web-library/reminder-send/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-rule/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** A reminder whose condition is facts of its subject: every `present` one written, none of the `absent` ones. */
interface FactCondition {
  /** The subject's table: its facts name it in `<subject>_id`. */
  subject: string;
  present: readonly string[];
  absent: readonly string[];
}

const QUOTATION_UNANSWERED: FactCondition = {
  subject: "quotation",
  present: ["quotation_sent"],
  absent: ["quotation_accepted", "quotation_declined", "quotation_expired", "quotation_withdrawn"],
};

/** The reminders checked by their subject's facts alone. */
const FACT_CONDITIONS: Readonly<Record<string, FactCondition>> = {
  "quotation-follow-up": QUOTATION_UNANSWERED,
  "quotation-expiring": QUOTATION_UNANSWERED,
  "approval-reminder": {
    subject: "approval",
    present: ["approval_sent"],
    absent: ["approval_approved", "approval_rejected", "approval_withdrawn"],
  },
  "appointment-reminder": {
    subject: "appointment",
    present: ["appointment_confirmed"],
    absent: ["appointment_canceled", "appointment_done"],
  },
  "review-request": { subject: "job", present: ["job_delivered"], absent: ["job_canceled"] },
  // A follow-up done (by hand, or as its lead was quoted or lost) sends nothing.
  "lead-follow-up": { subject: "lead_follow_up", present: [], absent: ["lead_follow_up_done"] },
};

/** The payment reminder's identifier: it holds while its request is sent and unpaid. */
const PAYMENT_REMINDER = "payment-reminder";

/** The payment request states a reminder is still worth sending in. */
const UNPAID_STATES = new Set(["sent", "overdue", "partly-paid"]);

/** Every reminder rule the platform plans (the reminders' `identifier`), as the emails table names them. */
export const PLATFORM_REMINDER_IDENTIFIERS: readonly string[] = [...Object.keys(FACT_CONDITIONS), PAYMENT_REMINDER];

/** Whether a subject's facts meet a condition. */
async function factsHold(database: Kysely<PlatformDatabase>, condition: FactCondition, subjectId: string) {
  const column = sql.ref(`${condition.subject}_id`);
  const fact = (table: string) => sql`exists (select 1 from ${sql.table(table)} where ${column} = ${subjectId})`;
  const checks = [...condition.present.map(fact), ...condition.absent.map((table) => sql`not ${fact(table)}`)];
  const { rows } = await sql<{ holds: boolean }>`select ${sql.join(checks, sql` and `)} as holds`.execute(database);
  return rows[0]!.holds;
}

/**
 * The reminder engine's rules for the platform's reminders (reminder-web-library's `sendDueReminders`), by
 * identifier: each checks, just before sending, that its subject still needs it (a quotation sent and unanswered, a
 * payment request sent and unpaid, an approval sent and unanswered, an appointment confirmed and neither canceled nor
 * done, a job delivered and not canceled, a lead's follow-up not done; else it is canceled), then sends through `send`, the platform's emails.
 *
 * @example
 * await sendDueReminders(database, { now, rules: createPlatformReminderRules(server, sendReminderEmail), quietTime });
 */
export function createPlatformReminderRules(
  server: PlatformServer,
  send: PlatformReminderSend,
): Record<string, ReminderRule> {
  const rules: Record<string, ReminderRule> = {};
  for (const [identifier, condition] of Object.entries(FACT_CONDITIONS))
    rules[identifier] = {
      holds: (reminder, transaction) =>
        factsHold(transaction as unknown as Kysely<PlatformDatabase>, condition, reminder.subjectId),
      send,
    };
  rules[PAYMENT_REMINDER] = {
    holds: async (reminder, transaction) => {
      const database = transaction as unknown as Kysely<PlatformDatabase>;
      const request = await readPaymentRequest(
        database,
        { paymentRequestId: reminder.subjectId },
        createPlatformOptions({ ...server, database }).payment,
      );
      return request !== undefined && UNPAID_STATES.has(request.state);
    },
    send,
  };
  return rules;
}
