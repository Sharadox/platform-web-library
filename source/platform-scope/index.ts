import type { Kysely } from "kysely";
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
 * Roles performs (`task_type_role`), as their feed shows it.
 *
 * @example
 * { action: "assigned-task", way: "write", scope: assignedTask() } // task-start
 */
export function assignedTask<Input>(): PlatformScope<Input> {
  return {
    name: "assigned",
    apply: async (database, input, caller) =>
      (await isAssigned(database, String((input as Fields).taskId), caller)) ? input : null,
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
