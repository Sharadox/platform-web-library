import { retryDraftInvoices } from "@sharadox/invoice-web-library/invoice-retry";
import { sendDueReminders } from "@sharadox/reminder-web-library/reminder-send";
import { expireQuotations } from "@sharadox/work-web-library/quotation-expire";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createPlatformReminderRules } from "@sharadox/platform-web-library/platform-reminder-rule";
import type { PlatformHourly } from "@sharadox/platform-web-library/platform-hourly/type";
import type { PlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-rule/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's hourly run (the site's `/api/reminder/send`, hourly at minute 7): expires the quotations past their
 * last day, issues again the invoices whose provider failed, then sends the reminders that are due (the platform's
 * rules, `createPlatformReminderRules`, each checked again just before; nothing during the configuration's quiet
 * hours and weekdays), each through `send`, the platform's emails. Answers what each step did.
 *
 * @example
 * const run = await runPlatformHourly(server, { send: sendReminderEmail });
 */
export async function runPlatformHourly(
  server: PlatformServer,
  { send }: { send: PlatformReminderSend },
): Promise<PlatformHourly> {
  const now = server.now?.() ?? new Date();
  const options = createPlatformOptions({ ...server, now: () => now });
  const { database } = server;
  const expiredQuotations = await expireQuotations(database, options.work);
  const invoices = await retryDraftInvoices(database, options.invoice);
  const reminders = await sendDueReminders(database, {
    now,
    rules: createPlatformReminderRules(server, send),
    quietTime: options.quietTime,
  });
  return { expiredQuotations, invoices, reminders };
}
