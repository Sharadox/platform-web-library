import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Makes a configuration table's retired rows (`configuration_retired`) exactly `rowIds`: rows left out of the
 * configuration but kept because other rows still use them. A row declared again stops being retired; writing the
 * same rows again changes nothing.
 *
 * @example
 * await writeRetiredRows(database, "item_type", keptItemTypeIds);
 */
export function writeRetiredRows(
  database: Kysely<PlatformDatabase>,
  tableName: string,
  rowIds: readonly string[],
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    let stale = transaction.deleteFrom("configuration_retired").where("table_name", "=", tableName);
    if (rowIds.length > 0) stale = stale.where("row_id", "not in", rowIds);
    await stale.execute();
    if (rowIds.length > 0)
      await transaction
        .insertInto("configuration_retired")
        .values(rowIds.map((rowId) => ({ table_name: tableName, row_id: rowId })))
        .onConflict((conflict) => conflict.columns(["table_name", "row_id"]).doNothing())
        .execute();
  });
}
