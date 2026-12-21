import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { writeRetiredRows } from "@sharadox/platform-web-library/configuration-retired-write";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Links each Role identifier of the configuration to its account Role (`role_link`), so the platform finds the
 * Roles' ids by the names the configuration uses. A Role left out keeps its link (the account Role stays, with whoever
 * has it), marked retired (`configuration_retired`) until it is declared again. Writing the same Roles again changes
 * nothing.
 *
 * @example
 * await writeRoleLinks(database, { workshop: workshopRoleId, index: indexRoleId });
 */
export function writeRoleLinks(
  database: Kysely<PlatformDatabase>,
  roleIds: Readonly<Record<string, string>>,
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const existing = await transaction.selectFrom("role_link").select(["id", "identifier", "role_id"]).execute();
    const declared = new Map(Object.entries(roleIds).map(([identifier, roleId]) => [identifier.toLowerCase(), roleId]));
    for (const row of existing)
      if (declared.has(row.identifier.toLowerCase()) && declared.get(row.identifier.toLowerCase()) !== row.role_id)
        await transaction.deleteFrom("role_link").where("id", "=", row.id).execute();
    for (const [identifier, roleId] of Object.entries(roleIds))
      await transaction
        .insertInto("role_link")
        .values({ identifier, role_id: roleId })
        .onConflict((conflict) => conflict.column("role_id").doNothing())
        .execute();
    await writeRetiredRows(
      transaction,
      "role_link",
      existing.filter((row) => !declared.has(row.identifier.toLowerCase())).map((row) => row.id),
    );
  });
}
