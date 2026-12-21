import type { Kysely } from "kysely";
import { listItems } from "@sharadox/work-web-library/item-list";
import { listTasks } from "@sharadox/work-web-library/task-list";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import type { JobProgress } from "@sharadox/platform-web-library/job-progress-read/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * How far a job has come: accepted, canceled, ready (every active item done), delivered, closed, and paid (every
 * request not canceled paid, one at least). The platform's operations read it before a work change and give it to
 * `onWorkChanged`, so the flow tells people only of what the change moved.
 *
 * @example
 * const before = await readJobProgress(transaction, jobId, flow);
 * await finishTask(transaction, { taskId }, options.workOperations);
 * await flow.hooks.onWorkChanged?.(transaction, { jobId, before });
 */
export async function readJobProgress(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  { options }: Pick<PlatformFlow, "options">,
): Promise<JobProgress> {
  const work = database as unknown as Kysely<WorkDatabase>;
  const facts = await database
    .selectFrom("job")
    .select((expression) => [
      expression
        .exists(
          expression
            .selectFrom("quotation")
            .innerJoin("quotation_accepted", "quotation_accepted.quotation_id", "quotation.id")
            .whereRef("quotation.job_id", "=", "job.id"),
        )
        .as("accepted"),
      expression
        .exists(expression.selectFrom("job_canceled").whereRef("job_canceled.job_id", "=", "job.id"))
        .as("canceled"),
      expression
        .exists(expression.selectFrom("job_delivered").whereRef("job_delivered.job_id", "=", "job.id"))
        .as("delivered"),
      expression.exists(expression.selectFrom("job_closed").whereRef("job_closed.job_id", "=", "job.id")).as("closed"),
    ])
    .where("job.id", "=", jobId)
    .executeTakeFirstOrThrow();
  const items = (await listItems(work, jobId, options.work.currency)).filter(
    (item) => !item.canceled && !item.pendingChange,
  );
  const tasks = await listTasks(work, { jobId }, options.workOperations);
  const ready =
    items.length > 0 &&
    items.every((item) => {
      const states = tasks.filter((task) => task.itemId === item.id).map((task) => task.state);
      return states.includes("finished") && states.every((state) => state === "finished" || state === "canceled");
    });
  const requests = (await listJobPaymentRequests(database, jobId, options.payment)).filter(
    ({ request }) => request.state !== "canceled",
  );
  return {
    accepted: Boolean(facts.accepted),
    canceled: Boolean(facts.canceled),
    ready,
    delivered: Boolean(facts.delivered),
    closed: Boolean(facts.closed),
    paid: requests.length > 0 && requests.every(({ request }) => request.state === "paid"),
  };
}
