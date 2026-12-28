import { retryDraftInvoices } from "@sharadox/invoice-web-library/invoice-retry";
import { sendDueReminders } from "@sharadox/reminder-web-library/reminder-send";
import { expireQuotations } from "@sharadox/work-web-library/quotation-expire";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createPlatformReminderRules } from "@sharadox/platform-web-library/platform-reminder-rule";
import type { PlatformHourly } from "@sharadox/platform-web-library/platform-hourly/type";
import { tellReadyTasks } from "@sharadox/platform-web-library/task-ready-tell";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { deliverPlatformMessages } from "@sharadox/platform-web-library/platform-message-deliver";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-rule/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's hourly run (the site's `/api/reminder/send`, hourly at minute 7): expires the quotations past their
 * last day, issues again the invoices whose provider failed, then sends the reminders that are due (the platform's
 * rules, `createPlatformReminderRules`, each checked again just before; nothing during the configuration's quiet
 * hours and weekdays), each through `send`, the platform's emails. With `message` (`createPlatformMessageSend`), each
 * client whose quotation expired hears it (`quotation-expired`), and staff hear of the tasks that became ready since
 * the last look (`tellReadyTasks`: arrivals, confirmed visits, dates). Last, it sends the outbox's messages: those
 * these steps wrote, those a change wrote and couldn't send, and again those that failed (`deliverPlatformMessages`
 * with `retry`). Answers what each step did.
 *
 * @example
 * const run = await runPlatformHourly(server, { send: createPlatformReminderSend(), message: createPlatformMessageSend() });
 */
export async function runPlatformHourly(
  server: PlatformServer,
  { send, message }: { send: PlatformReminderSend; message?: PlatformMessageSend },
): Promise<PlatformHourly> {
  const now = server.now?.() ?? new Date();
  const options = createPlatformOptions({ ...server, now: () => now });
  const { database } = server;
  const expiredQuotations = await expireQuotations(database, options.work);
  if (message)
    for (const quotationId of expiredQuotations) {
      const { job_id: jobId } = await database
        .selectFrom("quotation")
        .select("job_id")
        .where("id", "=", quotationId)
        .executeTakeFirstOrThrow();
      await inTransaction(database, (transaction) =>
        message({ identifier: "quotation-expired", audience: "client", subjectId: quotationId, jobId }, transaction),
      );
    }
  const invoices = await retryDraftInvoices(database, options.invoice);
  const reminders = await sendDueReminders(database, {
    now,
    rules: createPlatformReminderRules(server, send),
    quietTime: options.quietTime,
  });
  // The flow's options: its hooks tell the work what else blocks a task (payments, materials, visits).
  const readyTasks = message
    ? await tellReadyTasks(database, createPlatformFlow({ ...server, now: () => now }, { send: message }))
    : [];
  const messages = await deliverPlatformMessages(server, { retry: true });
  return { expiredQuotations, invoices, reminders, readyTasks, messages };
}
