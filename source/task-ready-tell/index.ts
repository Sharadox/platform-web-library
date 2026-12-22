import type { Kysely } from "kysely";
import { listTasks } from "@sharadox/work-web-library/task-list";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";

/** The open jobs: accepted, neither canceled, delivered nor closed. */
async function readOpenJobIds(database: Kysely<PlatformDatabase>): Promise<string[]> {
  const rows = await database
    .selectFrom("job")
    .select("job.id")
    .where(({ exists, not, selectFrom, and }) =>
      and([
        exists(
          selectFrom("quotation")
            .innerJoin("quotation_accepted", "quotation_accepted.quotation_id", "quotation.id")
            .whereRef("quotation.job_id", "=", "job.id"),
        ),
        not(exists(selectFrom("job_canceled").whereRef("job_canceled.job_id", "=", "job.id"))),
        not(exists(selectFrom("job_delivered").whereRef("job_delivered.job_id", "=", "job.id"))),
        not(exists(selectFrom("job_closed").whereRef("job_closed.job_id", "=", "job.id"))),
      ]),
    )
    .orderBy("job.id")
    .execute();
  return rows.map((row) => row.id);
}

/**
 * Tells staff of each task of a job (every open job when none is given) that became ready since it was seen blocked
 * (`task-ready`, to its type's Roles): a blocked task is kept in `task_blocked_seen`; once it is ready or scheduled,
 * the row goes and the message is sent, once. Run in the transaction of what may unblock tasks (a work change, a
 * payment) and hourly (arrivals, confirmed visits, dates). Answers the tasks told of, in their order.
 *
 * @example
 * await tellReadyTasks(transaction, flow, jobId);
 */
export async function tellReadyTasks(
  database: Kysely<PlatformDatabase>,
  flow: Pick<PlatformFlow, "options" | "send">,
  jobId?: string,
): Promise<string[]> {
  const told: string[] = [];
  for (const id of jobId ? [jobId] : await readOpenJobIds(database)) {
    const tasks = await listTasks(
      database as unknown as Kysely<WorkDatabase>,
      { jobId: id },
      flow.options.workOperations,
    );
    const blocked = tasks.filter((task) => task.state === "blocked").map((task) => task.id);
    if (blocked.length > 0)
      await database
        .insertInto("task_blocked_seen")
        .values(blocked.map((taskId) => ({ task_id: taskId })))
        .onConflict((conflict) => conflict.column("task_id").doNothing())
        .execute();
    const ready = tasks.filter((task) => task.state === "ready" || task.state === "scheduled").map((task) => task.id);
    if (ready.length === 0) continue;
    const seen = await database
      .deleteFrom("task_blocked_seen")
      .where("task_id", "in", ready)
      .returning("task_id")
      .execute();
    const seenIds = new Set(seen.map((row) => row.task_id));
    for (const taskId of ready.filter((task) => seenIds.has(task))) {
      await flow.send({ identifier: "task-ready", audience: "staff", subjectId: taskId, jobId: id }, database);
      told.push(taskId);
    }
  }
  return told;
}
