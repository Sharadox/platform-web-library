import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Where a task is: its job, and its item when it is an item's task. */
export interface TaskPlace {
  jobId: string;
  itemId: string | null;
  taskTypeId: string;
}

/**
 * Each task's job and item (an item's task through its item, a job task directly), by task id; tasks that aren't
 * there are left out.
 *
 * @example
 * const places = await readTaskPlaces(transaction, taskIds); // Map { taskId => { jobId, itemId, taskTypeId } }
 */
export async function readTaskPlaces(
  database: Kysely<PlatformDatabase>,
  taskIds: readonly string[],
): Promise<Map<string, TaskPlace>> {
  if (taskIds.length === 0) return new Map();
  const rows = await database
    .selectFrom("task")
    .leftJoin("task_item", "task_item.task_id", "task.id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .leftJoin("task_job", "task_job.task_id", "task.id")
    .select(["task.id", "task.task_type_id", "task_item.item_id", "item.job_id as item_job_id", "task_job.job_id"])
    .where("task.id", "in", taskIds)
    .execute();
  return new Map(
    rows.map((row) => [
      row.id,
      { jobId: (row.item_job_id ?? row.job_id)!, itemId: row.item_id, taskTypeId: row.task_type_id },
    ]),
  );
}
