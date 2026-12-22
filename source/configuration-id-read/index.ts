import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { ConfigurationIds } from "@sharadox/platform-web-library/configuration-id-read/type";

/**
 * The ids of the configuration's rows by their identifiers: tax rates, task types and item types, in the order their
 * rows were made, as operations take them (`item-create`'s `itemTypeId`, a lead's item types).
 *
 * @example
 * const { itemTypes } = await readConfigurationIds(database); // { curtain: "0195…", cushion: "0195…" }
 */
export async function readConfigurationIds(database: Kysely<PlatformDatabase>): Promise<ConfigurationIds> {
  const read = async (table: "tax_rate" | "task_type" | "item_type") =>
    Object.fromEntries(
      (await database.selectFrom(table).select(["id", "identifier"]).orderBy("id").execute()).map((row) => [
        row.identifier,
        row.id,
      ]),
    );
  return { taxRates: await read("tax_rate"), taskTypes: await read("task_type"), itemTypes: await read("item_type") };
}
