import { sql, type Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

const id = z.uuid();
const identifier = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** A work type, the task types it groups and the staff members who have it. */
const workType = z.object({
  id,
  identifier,
  taskTypes: z.array(identifier),
  staffMemberIds: z.array(id),
});

/** The work types, alphabetically, each with its task types (alphabetically) and its staff members. */
async function listWorkTypes(database: Kysely<PlatformDatabase>) {
  const types = await database.selectFrom("work_type").select(["id", "identifier"]).orderBy("identifier").execute();
  const taskTypes = await database
    .selectFrom("work_type_task_type")
    .innerJoin("task_type", "task_type.id", "work_type_task_type.task_type_id")
    .select(["work_type_task_type.work_type_id", "task_type.identifier"])
    .orderBy("task_type.identifier")
    .execute();
  const staff = await database
    .selectFrom("work_type_staff_member")
    .select(["work_type_id", "staff_member_id"])
    .orderBy("staff_member_id")
    .execute();
  return types.map((type) => ({
    ...type,
    taskTypes: taskTypes.filter((row) => row.work_type_id === type.id).map((row) => row.identifier),
    staffMemberIds: staff.filter((row) => row.work_type_id === type.id).map((row) => row.staff_member_id),
  }));
}

/**
 * Makes a staff member's work types exactly these (identifiers, without regard to case): refused for a staff member
 * that isn't there (`staff-member-missing`) or a work type that isn't (`work-type-unknown`).
 */
function setStaffWorkTypes(
  database: Kysely<PlatformDatabase>,
  { staffMemberId, workTypes }: { staffMemberId: string; workTypes: string[] },
) {
  return inTransaction(database, async (transaction) => {
    const member = await transaction
      .selectFrom("staff_member")
      .select("id")
      .where("id", "=", staffMemberId)
      .executeTakeFirst();
    if (!member) throw new WorkRefusal("staff-member-missing", { staffMemberId });
    const wanted = [...new Set(workTypes.map((workType) => workType.toLowerCase()))];
    const rows =
      wanted.length === 0
        ? []
        : await transaction
            .selectFrom("work_type")
            .select(["id", "identifier"])
            .where(sql<boolean>`lower(identifier) = any(${sql.val(wanted)}::text[])`)
            .execute();
    const unknown = wanted.find((workType) => !rows.some((row) => row.identifier.toLowerCase() === workType));
    if (unknown !== undefined) throw new WorkRefusal("work-type-unknown", { workType: unknown });
    await transaction.deleteFrom("work_type_staff_member").where("staff_member_id", "=", staffMemberId).execute();
    if (rows.length > 0)
      await transaction
        .insertInto("work_type_staff_member")
        .values(rows.map((row) => ({ work_type_id: row.id, staff_member_id: staffMemberId })))
        .execute();
    return null;
  });
}

/**
 * The platform's own operations on work types (owner's decision, 2026-12-21: what staff make, apart from their
 * Roles; the feed is filtered by them): `work-type-list` (every work type with its task types and staff members,
 * `configuration:read`) and `staff-work-type-set` (a staff member's work types, `staff:write`). Each is
 * `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createWorkTypeOperations();
 * await operations["staff-work-type-set"].run(database, { staffMemberId, workTypes: ["upholstery"] });
 */
export function createWorkTypeOperations() {
  return {
    "work-type-list": {
      name: "work-type-list",
      way: "read" as const,
      description:
        "Lists the work types (what staff make: upholstery, sewing…), alphabetically, each with the task types it groups and the staff members who have it.",
      input: z.object({}),
      output: z.array(workType),
      run: (database: Kysely<PlatformDatabase>) => listWorkTypes(database),
    },
    "staff-work-type-set": {
      name: "staff-work-type-set",
      way: "write" as const,
      description:
        "Sets a staff member's work types (identifiers, replacing the ones it had; an empty list takes them all away); the feed is filtered by them by default.",
      input: z.object({ staffMemberId: id, workTypes: z.array(identifier).max(50) }),
      output: z.null(),
      run: (database: Kysely<PlatformDatabase>, input: { staffMemberId: string; workTypes: string[] }) =>
        setStaffWorkTypes(database, input),
    },
  };
}
