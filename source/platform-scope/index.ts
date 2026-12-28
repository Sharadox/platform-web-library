import { sql, type Kysely } from "kysely";
import { normalizeLabelCode } from "@sharadox/work-web-library/item-label-read";
import { readCallerParties } from "@sharadox/platform-web-library/caller-party-read";
import { readOwnerParties, type OwnedThing } from "@sharadox/platform-web-library/owner-read";
import type { PlatformCaller, PlatformScope } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** The id a list is narrowed to when the caller has no Party: none has it, so the list is empty. */
export const NO_PARTY_ID = "00000000-0000-0000-0000-000000000000";

type Database = Kysely<PlatformDatabase>;
type Fields = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

/**
 * The caller's own Party named by a field: a value given must be one of the caller's Parties; one left out becomes
 * the caller's first (`NO_PARTY_ID` without one: an empty list), unless the input names another field that narrows
 * it already (`unless`, checked by another scope).
 *
 * @example
 * { action: "own-work", way: "read", scope: ownParty("clientPartyId") } // job-list
 */
export function ownParty<Input>(field: string, unless?: string): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (database, input, caller) => {
      const fields = input as Fields;
      const parties = await readCallerParties(database, caller.accountId);
      const given = text(fields[field]);
      if (given !== undefined) return parties.includes(given) ? input : null;
      if (unless !== undefined && fields[unless] !== undefined) return input;
      return { ...fields, [field]: parties[0] ?? NO_PARTY_ID } as Input;
    },
  };
}

/**
 * A thing the input names by a field (an id, or a referral code's text) that must belong to one of the caller's
 * Parties (`readOwnerParties`); an input without the field passes, for another scope to narrow.
 *
 * @example
 * { action: "own-work", way: "write", scope: ownThing("quotation", "quotationId") } // quotation-accept
 */
export function ownThing<Input>(thing: OwnedThing, field: string): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (database, input, caller) => {
      const id = text((input as Fields)[field]);
      if (id === undefined) return input;
      const [owners, parties] = await Promise.all([
        readOwnerParties(database, thing, id),
        readCallerParties(database, caller.accountId),
      ]);
      return owners.some((owner) => parties.includes(owner)) ? input : null;
    },
  };
}

/**
 * Every scope given, in order, each narrowing what the last answered.
 *
 * @example
 * everyScope(ownThing("job", "jobId"), ownParty("clientPartyId", "jobId")) // quotation-list
 */
export function everyScope<Input>(...scopes: readonly PlatformScope<Input>[]): PlatformScope<Input> {
  return {
    name: scopes[0]!.name,
    apply: async (database, input, caller) => {
      let narrowed: Input | null = input;
      for (const scope of scopes) {
        narrowed = await scope.apply(database, narrowed, caller);
        if (narrowed === null) return null;
      }
      return narrowed;
    },
  };
}

/** Whether a task is assigned to the caller, or is of a task type one of the caller's Roles performs. */
async function isAssigned(database: Database, taskId: string, caller: PlatformCaller): Promise<boolean> {
  const assigned = await database
    .selectFrom("task_assignee")
    .select("id")
    .where("task_id", "=", taskId)
    .where("account_id", "=", caller.accountId)
    .executeTakeFirst();
  if (assigned) return true;
  const performed = await database
    .selectFrom("task")
    .innerJoin("task_type_role", "task_type_role.task_type_id", "task.task_type_id")
    .select("task.id")
    .where("task.id", "=", taskId)
    .where("task_type_role.role_id", "in", caller.roleIds)
    .executeTakeFirst();
  return performed !== undefined;
}

/**
 * The task the input names (`taskId`) is the caller's to work on: assigned to them, or of a task type one of their
 * Roles performs (`task_type_role`), as their feed shows it; an input naming no task (a job's or an item's) is not.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: assignedTask() } // task-start
 */
export function assignedTask<Input>(): PlatformScope<Input> {
  return {
    name: "assigned",
    apply: async (database, input, caller) => {
      const taskId = text((input as Fields).taskId);
      return taskId !== undefined && (await isAssigned(database, taskId, caller)) ? input : null;
    },
  };
}

/**
 * A stock use (`kind: "use"`) of a material one of the caller's tasks needs (`task_material`, the tasks assigned to
 * them or of a task type their Roles perform), so the workshop records what it took without `stock:write`; transfers
 * and counts stay with the stock's staff.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: assignedMaterial() } // stock-movement-create
 */
export function assignedMaterial<Input>(): PlatformScope<Input> {
  return {
    name: "assigned",
    apply: async (database, input, caller) => {
      const fields = input as Fields;
      if (fields.kind !== "use") return null;
      const materials = await database
        .selectFrom("task_material")
        .select("task_id")
        .where("stock_item_id", "=", String(fields.stockItemId))
        .execute();
      for (const { task_id } of materials) if (await isAssigned(database, task_id, caller)) return input;
      return null;
    },
  };
}

/** The staff member linked to an account, if one is. */
const staffMemberOf = async (database: Database, accountId: string) =>
  (
    await database
      .selectFrom("staff_member_account")
      .select("staff_member_id")
      .where("account_id", "=", accountId)
      .executeTakeFirst()
  )?.staff_member_id;

/**
 * The staff member the input names (`staffMemberId`) is the caller's own (linked to their Account); left out, it
 * becomes theirs (refused when they have none). Their own time needs only `assigned-task:write`.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: ownStaffMember() } // time-entry-start
 */
export function ownStaffMember<Input>(): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (database, input, caller) => {
      const own = await staffMemberOf(database, caller.accountId);
      if (own === undefined) return null;
      const given = text((input as Fields).staffMemberId);
      if (given === undefined) return { ...(input as Fields), staffMemberId: own } as Input;
      return given === own ? input : null;
    },
  };
}

/**
 * The time entry the input names (`timeEntryId`) is the caller's own staff member's.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: ownTimeEntry() } // time-entry-update
 */
export function ownTimeEntry<Input>(): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (database, input, caller) => {
      const entry = await database
        .selectFrom("time_entry")
        .innerJoin("staff_member_account", "staff_member_account.staff_member_id", "time_entry.staff_member_id")
        .select("time_entry.id")
        .where("time_entry.id", "=", String((input as Fields).timeEntryId))
        .where("staff_member_account.account_id", "=", caller.accountId)
        .executeTakeFirst();
      return entry ? input : null;
    },
  };
}

/** What a Party is to the company: the Action it is managed with is the client's, the supplier's or the referrer's. */
export type PartyRole = "client" | "supplier" | "referrer";

const ROLE_TABLES = { client: "party_client", supplier: "party_supplier", referrer: "party_referrer" } as const;

/** A Party's roles (none counts as a client: a person or company the company works for). */
async function rolesOf(database: Database, partyId: string): Promise<PartyRole[] | null> {
  const party = await database.selectFrom("party").select("id").where("id", "=", partyId).executeTakeFirst();
  if (!party) return null;
  const roles: PartyRole[] = [];
  for (const role of Object.keys(ROLE_TABLES) as PartyRole[]) {
    const row = await database
      .selectFrom(ROLE_TABLES[role])
      .select("id")
      .where("party_id", "=", partyId)
      .executeTakeFirst();
    if (row) roles.push(role);
  }
  return roles.length === 0 ? ["client"] : roles;
}

/**
 * The Parties the input names (`partyId`, `mergedPartyId`) and the roles it gives (`roles`, none counting as a
 * client) are of this role, so the role's Action manages them (`client`, `supplier`, or `referral` for referrers); a
 * list (`role`) is narrowed to it when left out. A Party that doesn't exist passes, for the operation to refuse.
 *
 * @example
 * { action: "supplier", way: "write", scope: partyRole("supplier") } // party-update
 */
export function partyRole<Input>(role: PartyRole): PlatformScope<Input> {
  return {
    name: "party-role",
    apply: async (database, input) => {
      const fields = input as Fields;
      const given = fields.roles as PartyRole[] | undefined;
      const creating = typeof fields.name === "string" && !("partyId" in fields);
      if ((creating || given !== undefined) && !(given?.length ? given : ["client"]).includes(role)) return null;
      if (!creating && !("partyId" in fields)) {
        if (fields.role === undefined) return { ...fields, role } as Input;
        return fields.role === role ? input : null;
      }
      for (const field of ["partyId", "mergedPartyId"]) {
        const partyId = text(fields[field]);
        if (partyId === undefined) continue;
        const roles = await rolesOf(database, partyId);
        if (roles !== null && !roles.includes(role)) return null;
      }
      return input;
    },
  };
}

/** A job's states while it is open: accepted, and neither closed (delivered with nothing owed) nor canceled. */
export const OPEN_JOB_STATES = ["accepted", "booked", "in-progress", "delivered"] as const;

/**
 * Whether a job is open, the workshop's to see: one of its quotations is accepted, and it is neither canceled nor
 * closed (closed once delivered, every job task included, and fully paid), so it still has tasks to finish, money
 * owed, or goods to deliver and install.
 *
 * @example
 * if (await isOpenJob(database, jobId)) …; // what the workshop sees
 */
export async function isOpenJob(database: Database, jobId: string | undefined): Promise<boolean> {
  if (jobId === undefined) return false;
  const { rows } = await sql<{ open: boolean }>`
    select exists (
      select 1 from job
      where job.id = ${jobId}
        and exists (select 1 from quotation join quotation_accepted on quotation_accepted.quotation_id = quotation.id
          where quotation.job_id = job.id)
        and not exists (select 1 from job_canceled where job_canceled.job_id = job.id)
        and not exists (select 1 from job_closed where job_closed.job_id = job.id)
    ) as open`.execute(database);
  return rows[0]!.open;
}

/** The job of an item, if the item is there. */
const jobOfItem = async (database: Database, itemId: string | undefined) =>
  itemId === undefined
    ? undefined
    : (await database.selectFrom("item").select("job_id").where("id", "=", itemId).executeTakeFirst())?.job_id;

/** The job of a task (its item's, or its own for a job task), if the task is there. */
const jobOfTask = async (database: Database, taskId: string | undefined) => {
  if (taskId === undefined) return undefined;
  const row = await database
    .selectFrom("task")
    .leftJoin("task_item", "task_item.task_id", "task.id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .leftJoin("task_job", "task_job.task_id", "task.id")
    .select(["item.job_id as item_job_id", "task_job.job_id as task_job_id"])
    .where("task.id", "=", taskId)
    .executeTakeFirst();
  return row?.item_job_id ?? row?.task_job_id ?? undefined;
};

/** The job of the item whose label code this is, if one is. */
const jobOfLabel = async (database: Database, code: string | undefined) => {
  const normalized = code === undefined ? null : normalizeLabelCode(code);
  if (normalized === null) return undefined;
  return (
    await database
      .selectFrom("item_label")
      .innerJoin("item", "item.id", "item_label.item_id")
      .select("item.job_id")
      .where("item_label.code", "=", normalized)
      .executeTakeFirst()
  )?.job_id;
};

/**
 * The job the input names is open (`OPEN_JOB_STATES`: accepted, not yet closed nor canceled), directly (`jobId`) or
 * through its item (`itemId`, a label's `code`) or task (`taskId`), whichever the input has: what the workshop sees (`open-job`). A
 * list of jobs (`job-list`) must ask for one open state.
 *
 * @example
 * { action: "open-job", way: "read", scope: openJob() } // job-read, item-read, task-list
 */
export function openJob<Input>(): PlatformScope<Input> {
  return {
    name: "open-job",
    apply: async (database, input) => {
      const fields = input as Fields;
      if (!["jobId", "itemId", "taskId", "code"].some((field) => field in fields))
        return (OPEN_JOB_STATES as readonly unknown[]).includes(fields.state) ? input : null;
      const jobId =
        text(fields.jobId) ??
        (await jobOfItem(database, text(fields.itemId))) ??
        (await jobOfTask(database, text(fields.taskId))) ??
        (await jobOfLabel(database, text(fields.code)));
      return (await isOpenJob(database, jobId)) ? input : null;
    },
  };
}

/**
 * The job the input names, directly (`jobId`) or through its item (`itemId`) or task (`taskId`), belongs to one of the
 * caller's Parties (`readOwnerParties`); an input naming none, or a thing that isn't there, is not the caller's.
 *
 * @example
 * { action: "own-work", way: "read", scope: ownJob() } // task-list
 */
export function ownJob<Input>(): PlatformScope<Input> {
  return {
    name: "own",
    apply: async (database, input, caller) => {
      const fields = input as Fields;
      const jobId =
        text(fields.jobId) ??
        (await jobOfItem(database, text(fields.itemId))) ??
        (await jobOfTask(database, text(fields.taskId)));
      const [owners, parties] = await Promise.all([
        jobId === undefined ? [] : readOwnerParties(database, "job", jobId),
        readCallerParties(database, caller.accountId),
      ]);
      return owners.some((owner) => parties.includes(owner)) ? input : null;
    },
  };
}
