import type { Kysely } from "kysely";
import { readFileUse } from "@sharadox/platform-web-library/file-thing";
import { assignedTask, openJob, ownThing } from "@sharadox/platform-web-library/platform-scope";
import type { FileThing, FileUse } from "@sharadox/platform-web-library/file-thing/type";
import type { PlatformCaller, PlatformScope } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;
type Fields = Record<string, unknown>;

/** What a further check of a file's thing answers: the input to run with, or null when the caller may not. */
type FileCheck = (database: Database, use: FileUse, input: Fields, caller: PlatformCaller) => Promise<Fields | null>;

/** The thing an input names: directly (`thing`, `thingId`), or through its file (`fileId`); undefined for no file. */
async function readUseOfInput(database: Database, fields: Fields): Promise<FileUse | undefined> {
  if (typeof fields.fileId === "string") return readFileUse(database, fields.fileId);
  return {
    thing: fields.thing as FileThing,
    thingId: typeof fields.thingId === "string" ? fields.thingId : null,
    staffOnly: false,
  };
}

/**
 * A file operation on one of `things`, the thing the input names (`thing` and `thingId`) or its file's (`fileId`),
 * then `check` when given. A file that doesn't exist passes (with no check), for the operation to refuse.
 *
 * @example
 * { action: "item", way: "write", scope: fileOf(["item"]) } // file-upload-create of an item's photo
 */
export function fileOf<Input>(things: readonly FileThing[], check?: FileCheck): PlatformScope<Input> {
  return {
    name: check === undefined ? "file" : "own",
    apply: async (database, input, caller) => {
      const fields = input as Fields;
      const use = await readUseOfInput(database, fields);
      if (use === undefined) return typeof fields.fileId === "string" && check === undefined ? input : null;
      if (!things.includes(use.thing)) return null;
      return check === undefined ? input : ((await check(database, use, fields, caller)) as Input | null);
    },
  };
}

/** The field each thing's id goes in for the platform's scopes. */
const ID_FIELDS: Partial<Record<FileThing, string>> = { job: "jobId", item: "itemId", task: "taskId" };

/**
 * A file of an open job's thing (the job, an item, a task: `openJob()`), what the workshop sees.
 *
 * @example
 * { action: "open-job", way: "read", scope: openJobFile() } // file-list
 */
export function openJobFile<Input>(): PlatformScope<Input> {
  return {
    ...fileOf<Input>(["job", "item", "task"], async (database, use, input, caller) =>
      (await openJob().apply(database, { [ID_FIELDS[use.thing]!]: use.thingId }, caller)) === null ? null : input,
    ),
    name: "open-job",
  };
}

/**
 * A file of a task the caller works on (`assignedTask()`): the photos of their own work.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: assignedTaskFile() } // file-upload-complete
 */
export function assignedTaskFile<Input>(): PlatformScope<Input> {
  return {
    ...fileOf<Input>(["task"], async (database, use, input, caller) =>
      (await assignedTask().apply(database, { taskId: use.thingId }, caller)) === null ? null : input,
    ),
    name: "assigned",
  };
}

/**
 * The job a job's, item's, task's or approval's file belongs to. A linked file's thing is always there (its link
 * goes with it), and every task is an item's or the job's.
 */
async function jobOfUse(database: Database, { thing, thingId }: FileUse): Promise<string> {
  const id = thingId!;
  if (thing === "job") return id;
  if (thing === "item")
    return (await database.selectFrom("item").select("job_id").where("id", "=", id).executeTakeFirstOrThrow()).job_id;
  if (thing === "approval")
    return (await database.selectFrom("approval").select("job_id").where("id", "=", id).executeTakeFirstOrThrow())
      .job_id;
  const row = await database
    .selectFrom("task")
    .leftJoin("task_item", "task_item.task_id", "task.id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .leftJoin("task_job", "task_job.task_id", "task.id")
    .select(["item.job_id as item_job_id", "task_job.job_id as task_job_id"])
    .where("task.id", "=", id)
    .executeTakeFirstOrThrow();
  return (row.item_job_id ?? row.task_job_id)!;
}

/**
 * A file of the caller's own work as a client (a job of one of their Parties, its items, tasks and approvals), never
 * one kept for staff (`file_staff_only`); a list is narrowed to the files clients see (`clientVisible`).
 *
 * @example
 * { action: "own-work", way: "read", scope: ownWorkFile() } // file-read
 */
export function ownWorkFile<Input>(): PlatformScope<Input> {
  return fileOf<Input>(["job", "item", "task", "approval"], async (database, use, input, caller) => {
    if (use.staffOnly) return null;
    const jobId = await jobOfUse(database, use);
    if ((await ownThing("job", "jobId").apply(database, { jobId }, caller)) === null) return null;
    return "fileId" in input ? input : { ...input, clientVisible: true };
  });
}

/** The job of a job, an item or an approval named by an upload, or undefined when it isn't there. */
async function jobOfUpload(database: Database, thing: FileThing, thingId: string): Promise<string | undefined> {
  if (thing === "job") return thingId;
  const table = thing === "item" ? "item" : "approval";
  return (await database.selectFrom(table).select("job_id").where("id", "=", thingId).executeTakeFirst())?.job_id;
}

/**
 * A client's upload to their own work (a job of one of their Parties, its items and approvals: never a task, the
 * workshop's, nor another client's): starting it and completing it each name the thing, so both are checked. What a
 * client uploads is never kept from them (`staffOnly` is dropped). The bytes pass the same checks as staff's, in
 * `file-upload-complete`.
 *
 * @example
 * { action: "own-work", way: "write", scope: ownWorkUpload() } // file-upload-create, file-upload-complete
 */
export function ownWorkUpload<Input>(): PlatformScope<Input> {
  return {
    ...fileOf<Input>(["job", "item", "approval"], async (database, use, input, caller) => {
      if (use.thingId === null) return null;
      const jobId = await jobOfUpload(database, use.thing, use.thingId);
      if (jobId === undefined || (await ownThing("job", "jobId").apply(database, { jobId }, caller)) === null)
        return null;
      return Object.fromEntries(Object.entries(input).filter(([field]) => field !== "staffOnly"));
    }),
    name: "own",
  };
}
