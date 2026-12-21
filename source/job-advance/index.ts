import type { Kysely } from "kysely";
import { closeJob } from "@sharadox/work-web-library/job-close";
import { deliverCompleteJob } from "@sharadox/work-web-library/job-complete-deliver";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { earnJobCommission } from "@sharadox/platform-web-library/job-commission-earn";
import { sendJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-send";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import type { JobProgress } from "@sharadox/platform-web-library/job-progress-read/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Takes an accepted job as far as its facts allow, in the transaction of what moved it (a task finished, a payment
 * received): delivers it when complete (`deliverCompleteJob`), sends the requests due before delivery once every item
 * is done and those due on delivery once delivered, earns its commission at the company's `referral.earnedWhen`
 * (paid in full, or delivered), and closes it once delivered with nothing owed. Given the progress read before the
 * change, it also tells the client the job is ready (`job-ready`) or delivered (`job-delivered`) when that changed.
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
  if (before && !before.delivered && progress.delivered)
    await flow.send({ identifier: "job-delivered", audience: "client", subjectId: jobId, jobId }, database);
  progress = await readJobProgress(database, jobId, flow);
  const earned = flow.server.configuration.referral.earnedWhen === "delivered" ? progress.delivered : progress.paid;
  if (earned) await earnJobCommission(database, jobId, flow);
  if (progress.delivered && progress.paid) {
    await closeJob(database as unknown as Kysely<WorkDatabase>, jobId);
    progress = { ...progress, closed: true };
  }
  return progress;
}
