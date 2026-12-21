import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readJobProgress } from "@sharadox/platform-web-library/job-progress-read";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";

type Database = Kysely<PlatformDatabase>;
type Fields = Record<string, unknown>;
/** Finds the job an operation's input changes, if it exists. */
type JobFind = (database: Database, input: Fields) => Promise<string | undefined>;

const ofTask: JobFind = async (database, input) =>
  (await readTaskPlaces(database, [String(input.taskId)])).get(String(input.taskId))?.jobId;
const ofItem: JobFind = async (database, input) =>
  (await database.selectFrom("item").select("job_id").where("id", "=", String(input.itemId)).executeTakeFirst())
    ?.job_id;
const ofApproval: JobFind = async (database, input) =>
  (await database.selectFrom("approval").select("job_id").where("id", "=", String(input.approvalId)).executeTakeFirst())
    ?.job_id;
const ofJobOrItem: JobFind = async (database, input) =>
  typeof input.jobId === "string" ? input.jobId : ofItem(database, input);

/**
 * The operations that move a job's progress without work-web-library telling anyone (tasks' states, items made or
 * canceled, approvals answered, which apply change orders), each with how its job is found from its input.
 */
export const WORK_CHANGES: Readonly<Record<string, JobFind>> = {
  "task-start": ofTask,
  "task-finish": ofTask,
  "task-hold": ofTask,
  "task-resume": ofTask,
  "task-reopen": ofTask,
  "task-cancel": ofTask,
  "task-create": ofJobOrItem,
  "item-create": ofJobOrItem,
  "item-cancel": ofItem,
  "approval-approve": ofApproval,
  "approval-reject": ofApproval,
};

/**
 * Runs an operation in one transaction with the flow told of what it changed: for a work change (`WORK_CHANGES`),
 * the job's progress is read before (`readJobProgress`) and `onWorkChanged` called after, so the flow sends the
 * requests now due, says the job is ready or delivered, earns the commission and closes it; after `job-cancel`,
 * `onJobCanceled` cancels its open requests, commission and reminders and releases its stock. Any other operation
 * just runs. A throw undoes it all.
 *
 * @example
 * const result = await runWorkChange(database, flow, "task-finish", { taskId }, (transaction) => run(transaction));
 */
export function runWorkChange<Result>(
  database: Database,
  flow: Pick<PlatformFlow, "options" | "hooks">,
  name: string,
  input: unknown,
  run: (transaction: Database) => Promise<Result>,
): Promise<Result> {
  const fields = input as Fields;
  const find = WORK_CHANGES[name];
  if (!find && name !== "job-cancel") return run(database);
  return inTransaction(database, async (transaction) => {
    if (!find) {
      const result = await run(transaction);
      await flow.hooks.onJobCanceled!(transaction, { jobId: String(fields.jobId), reason: String(fields.reason) });
      return result;
    }
    const jobId = await find(transaction, fields);
    // A thing that isn't there: the operation refuses it.
    if (!jobId) return run(transaction);
    const before = await readJobProgress(transaction, jobId, flow);
    const result = await run(transaction);
    await flow.hooks.onWorkChanged!(transaction, { jobId, before });
    return result;
  });
}
