import type { Kysely } from "kysely";
import { z } from "zod";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;

const id = z.uuid();
const author = z.string().nullable();
const jobNote = z.object({ id, text: z.string(), createdAt: z.date(), author });
const taskNote = jobNote.extend({ taskId: id });

/** One of a task, an item or a job: whose tasks' notes are listed. */
const target = z
  .object({ taskId: id.optional(), itemId: id.optional(), jobId: id.optional() })
  .refine(
    (value) => [value.taskId, value.itemId, value.jobId].filter((given) => given !== undefined).length === 1,
    "give one of taskId, itemId and jobId",
  );

/**
 * Who wrote each record, by the Application Account in its `created_by`: the staff member's name when the Account is
 * a staff member's, else the Account's Name. A record a system job wrote, or whose author's Account is gone, has none.
 */
async function readAuthors(database: Database, applicationAccountIds: readonly (string | null)[]) {
  const ids = [...new Set(applicationAccountIds.filter((given) => given !== null))];
  if (ids.length === 0) return new Map<string, string>();
  const accounts = await onAccountPath(database, (account) =>
    account
      .selectFrom("application_account")
      .innerJoin("account", "account.id", "application_account.account_id")
      .select(["application_account.id", "account.id as account_id", "account.name"])
      .where("application_account.id", "in", ids)
      .execute(),
  );
  // Every Application Account belongs to an Account, so the accounts found are never none here.
  const staff = await database
    .selectFrom("staff_member_account")
    .innerJoin("staff_member", "staff_member.id", "staff_member_account.staff_member_id")
    .select(["staff_member_account.account_id", "staff_member.name"])
    .where(
      "staff_member_account.account_id",
      "in",
      accounts.map((row) => row.account_id),
    )
    .execute();
  return new Map(
    accounts.map((row) => [row.id, staff.find((member) => member.account_id === row.account_id)?.name ?? row.name]),
  );
}

/**
 * A record's author by its `created_by`: none for a system job's. `created_by` is set to null when its Application
 * Account goes, and every Application Account has an Account, so an author is always found.
 */
function authorOf(authors: ReadonlyMap<string, string>, createdBy: string | null) {
  return createdBy === null ? null : authors.get(createdBy)!;
}

/** The tasks of a task, an item or a job (its items' and its own). */
async function targetTasks(database: Database, { taskId, itemId, jobId }: z.infer<typeof target>) {
  if (taskId !== undefined) return [taskId];
  if (itemId !== undefined)
    return (await database.selectFrom("task_item").select("task_id").where("item_id", "=", itemId).execute()).map(
      (row) => row.task_id,
    );
  const ofItems = await database
    .selectFrom("task_item")
    .innerJoin("item", "item.id", "task_item.item_id")
    .select("task_item.task_id")
    .where("item.job_id", "=", jobId!)
    .execute();
  const own = await database.selectFrom("task_job").select("task_id").where("job_id", "=", jobId!).execute();
  return [...ofItems, ...own].map((row) => row.task_id);
}

/**
 * The platform's operations on notes with their authors (the work library keeps notes with the Application Account
 * that wrote them; only the platform knows people's names):
 * - `job-note-list`: a job's notes, oldest first, each with its author;
 * - `task-note-list`: the notes of a task, an item's tasks or a job's tasks (its items' and its own), oldest first,
 *   each with its task and author (the feed's Add Note and `task-update` write them).
 *
 * An author is the staff member's name when the Account is a staff member's, else the Account's Name; none for a note
 * a system job wrote. Each is `{ name, way, description, input, output, run }`, for the registry.
 *
 * @example
 * const operations = createNoteOperations();
 * await operations["task-note-list"].run(database, { jobId }); // [{ id, taskId, text, createdAt, author: "Nilson" }]
 */
export function createNoteOperations() {
  return {
    "job-note-list": {
      name: "job-note-list",
      way: "read" as const,
      description:
        "Lists a job's notes, oldest first, each with its text, when it was written and its author (the staff member's name, else the Account's Name; null when a system job wrote it).",
      input: z.object({ jobId: id }),
      output: z.array(jobNote),
      run: async (database: Database, { jobId }: { jobId: string }) => {
        const notes = await database
          .selectFrom("job_note")
          .select(["id", "text", "created_at", "created_by"])
          .where("job_id", "=", jobId)
          .orderBy("id")
          .execute();
        const authors = await readAuthors(
          database,
          notes.map((note) => note.created_by),
        );
        return notes.map((note) => ({
          id: note.id,
          text: note.text,
          createdAt: note.created_at,
          author: authorOf(authors, note.created_by),
        }));
      },
    },
    "task-note-list": {
      name: "task-note-list",
      way: "read" as const,
      description:
        "Lists the notes of a task, an item's tasks or a job's tasks (its items' and its own), oldest first, each with its task, text, when it was written and its author (the staff member's name, else the Account's Name; null when a system job wrote it).",
      input: target,
      output: z.array(taskNote),
      run: async (database: Database, input: z.infer<typeof target>) => {
        const taskIds = await targetTasks(database, input);
        if (taskIds.length === 0) return [];
        const notes = await database
          .selectFrom("task_note")
          .select(["id", "task_id", "text", "created_at", "created_by"])
          .where("task_id", "in", taskIds)
          .orderBy("id")
          .execute();
        const authors = await readAuthors(
          database,
          notes.map((note) => note.created_by),
        );
        return notes.map((note) => ({
          id: note.id,
          taskId: note.task_id,
          text: note.text,
          createdAt: note.created_at,
          author: authorOf(authors, note.created_by),
        }));
      },
    },
  };
}
