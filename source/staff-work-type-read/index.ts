import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The work types of the staff member linked to an account (`staff_member_account`), by id, in no order: none when the
 * account is no staff member's or its staff member has none.
 *
 * @example
 * const workTypeIds = await readAccountWorkTypes(database, accountId);
 */
export async function readAccountWorkTypes(database: Kysely<PlatformDatabase>, accountId: string): Promise<string[]> {
  const rows = await database
    .selectFrom("work_type_staff_member")
    .innerJoin("staff_member_account", "staff_member_account.staff_member_id", "work_type_staff_member.staff_member_id")
    .select("work_type_staff_member.work_type_id")
    .where("staff_member_account.account_id", "=", accountId)
    .execute();
  return rows.map(({ work_type_id }) => work_type_id);
}
