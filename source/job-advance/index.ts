import type { Kysely } from "kysely";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";
import { addDays } from "@sharadox/time-web-library/day-add";
import { zonedTime } from "@sharadox/time-web-library/zoned-time";
import { closeJob } from "@sharadox/work-web-library/job-close";
import { deliverCompleteJob } from "@sharadox/work-web-library/job-complete-deliver";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
import { sendJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-send";
import { tellReadyTasks } from "@sharadox/platform-web-library/task-ready-tell";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import type { JobProgress } from "@sharadox/platform-web-library/job-progress-read/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Takes an accepted job as far as its facts allow, in the transaction of what moved it (a task finished, a payment
 * received): delivers it when complete (`deliverCompleteJob`), sends the requests due before delivery once every item
 * is done and those due on delivery once delivered, earns its commission at the company's `referral.earnedWhen`
 * (paid in full, or delivered), and closes it once delivered with nothing owed. Given the progress read before the
 * change, it also tells the client the job is ready (`job-ready`) or delivered (`job-delivered`) when that changed,
 * and on delivery plans the review request (`reminders.reviewDaysAfterDelivery` days later, at the start of the working
 * day) when the company has a review address; while not delivered, staff hear of each task it made ready
 * (`tellReadyTasks`).
 * A job not accepted, canceled or closed is left as it is. Answers the progress after.
 *
 * @example
 * await advanceJob(transaction, { jobId, before }, flow);
 */
export async function advanceJob(
  database: Kysely<PlatformDatabase>,
  { jobId, before }: { jobId: string; before?: JobProgress },
  flow: Pick<PlatformFlow, "server" | "options" | "send">,
): Promise<JobProgress> {
  let progress = await readJobProgress(database, jobId, flow);
  if (!progress.accepted || progress.canceled || progress.closed) return progress;
  if (!progress.delivered && (await deliverCompleteJob(database as unknown as Kysely<WorkDatabase>, jobId)))
    progress = { ...progress, delivered: true };
  if (progress.ready) await sendJobPaymentRequests(database, { jobId, moment: "before-delivery" }, flow);
  if (progress.delivered) await sendJobPaymentRequests(database, { jobId, moment: "on-delivery" }, flow);
  if (before && !before.ready && progress.ready)
    await flow.send({ identifier: "job-ready", audience: "client", subjectId: jobId, jobId }, database);
  if (before && !before.delivered && progress.delivered) {
    await flow.send({ identifier: "job-delivered", audience: "client", subjectId: jobId, jobId }, database);
    const { reminders, scheduling, company } = flow.server.configuration;
    if (reminders.reviewAddress)
      await planReminder(
        database as unknown as Kysely<ReminderDatabase>,
        {
          identifier: "review-request",
          subjectId: jobId,
          dueAt: zonedTime(
            addDays(readPlatformToday(flow.server), reminders.reviewDaysAfterDelivery),
            scheduling.hours[0],
            company.timeZone,
          ),
        },
        { quietTime: flow.options.quietTime },
      );
  }
  progress = await readJobProgress(database, jobId, flow);
  const earned = flow.server.configuration.referral.earnedWhen === "delivered" ? progress.delivered : progress.paid;
  if (earned) await earnJobCommission(database, jobId, flow);
  if (progress.delivered && progress.paid) {
    await closeJob(database as unknown as Kysely<WorkDatabase>, jobId);
    progress = { ...progress, closed: true };
  }
  if (!progress.delivered) await tellReadyTasks(database, flow, jobId);
  return progress;
}
