import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The ids of a configuration table's rows that staff changed in the Configuration area (`configuration_edited`):
 * `preparePlatform` no longer overwrites or deletes them.
 *
 * @example
 * const edited = await readEditedRows(database, "warehouse"); // Set { "0193…" }
 */
export async function readEditedRows(database: Kysely<PlatformDatabase>, tableName: string): Promise<Set<string>> {
  const rows = await database
    .selectFrom("configuration_edited")
    .select("row_id")
    .where("table_name", "=", tableName)
    .execute();
  return new Set(rows.map((row) => row.row_id));
}
