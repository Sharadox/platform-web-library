import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readWorkConfiguration } from "@sharadox/work-web-library/work-configuration-read";
import type { Kysely } from "kysely";
import type { WorkConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;

/** The work's configuration sections, each with its table and the field its entries are known by. */
const SECTIONS = [
  { section: "taxRates", table: "tax_rate", field: "identifier" },
  { section: "taskTypes", table: "task_type", field: "identifier" },
  { section: "itemTypes", table: "item_type", field: "identifier" },
  { section: "jobTasks", table: "job_task_template", field: "key" },
] as const;

/** The stock operations whose answer is the warehouse or the storage location they made or changed. */
const STOCK_EDITS: Readonly<Record<string, "warehouse" | "storage_location">> = {
  "warehouse-create": "warehouse",
  "warehouse-update": "warehouse",
  "storage-location-create": "storage_location",
  "storage-location-update": "storage_location",
};

/**
 * The operations that change rows `preparePlatform` syncs from the configuration in code: the work's configuration
 * (`configuration-update`) and the stock's warehouses and storage locations.
 */
export const CONFIGURATION_EDITS: ReadonlySet<string> = new Set(["configuration-update", ...Object.keys(STOCK_EDITS)]);

/** Each entry of a section by its name, lowercase, as its JSON (to see what changed). */
const entriesOf = (configuration: WorkConfiguration, section: (typeof SECTIONS)[number]) =>
  new Map(
    (configuration[section.section] as unknown as readonly Record<string, unknown>[]).map((entry) => [
      String(entry[section.field]).toLowerCase(),
      JSON.stringify(entry),
    ]),
  );

/** Marks rows edited (`configuration_edited`), once each. */
async function markEdited(database: Database, tableName: string, ids: readonly string[]): Promise<void> {
  await database
    .insertInto("configuration_edited")
    .values(ids.map((row_id) => ({ table_name: tableName, row_id })))
    .onConflict((conflict) => conflict.columns(["table_name", "row_id"]).doNothing())
    .execute();
}

/** The work configuration's rows that `configuration-update` added or changed, by table. */
async function markWorkEdits(database: Database, before: WorkConfiguration, after: WorkConfiguration) {
  for (const section of SECTIONS) {
    const old = entriesOf(before, section);
    const changed = [...entriesOf(after, section)]
      .filter(([name, entry]) => old.get(name) !== entry)
      .map(([name]) => name);
    if (changed.length === 0) continue;
    const rows =
      section.table === "job_task_template"
        ? await database.selectFrom("job_task_template").select(["id", "key as name"]).execute()
        : await database.selectFrom(section.table).select(["id", "identifier as name"]).execute();
    await markEdited(
      database,
      section.table,
      rows.filter((row) => changed.includes(row.name.toLowerCase())).map((row) => row.id),
    );
  }
}

/**
 * Runs an operation and, for those that change what `preparePlatform` syncs (`CONFIGURATION_EDITS`), marks the rows
 * it added or changed as edited in the Configuration area (`configuration_edited`) in the same transaction, so
 * preparing the platform again keeps them as staff left them: for `configuration-update`, the tax rates, task types,
 * item types (with their task templates) and job tasks whose entries differ from before; for the stock's, the
 * warehouse or storage location answered. A refused change marks nothing. Rows deleted here can't be marked: a row
 * the configuration in code still declares comes back when the platform is prepared again.
 *
 * @example
 * const result = await editConfiguration(database, { name, currency: "EUR" }, (on) => operation.run(on, input));
 */
export function editConfiguration<Result>(
  database: Database,
  { name, currency }: { name: string; currency: string },
  run: (database: Database) => Promise<Result>,
): Promise<Result> {
  if (!CONFIGURATION_EDITS.has(name)) return run(database);
  return inTransaction(database, async (transaction) => {
    const stock = STOCK_EDITS[name];
    if (stock) {
      const result = await run(transaction);
      await markEdited(transaction, stock, [(result as { id: string }).id]);
      return result;
    }
    const before = await readWorkConfiguration(transaction, { currency });
    const result = await run(transaction);
    await markWorkEdits(transaction, before, await readWorkConfiguration(transaction, { currency }));
    return result;
  });
}
