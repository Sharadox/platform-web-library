import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readWorkConfiguration } from "@sharadox/work-web-library/work-configuration-read";
import { writeWorkConfiguration } from "@sharadox/work-web-library/work-configuration-write";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import { writeRetiredRows } from "@sharadox/platform-web-library/configuration-retired-write";
import type {
  ItemTypeConfiguration,
  KeptTable,
  WorkConfiguration,
} from "@sharadox/work-web-library/work-configuration-write/type";
import type {
  PlatformConfiguration,
  PlatformItemType,
} from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;

/** The work's configuration tables whose rows can be retired. */
const KEPT_TABLES: readonly KeptTable[] = ["tax_rate", "task_type", "item_type", "task_template", "job_task_template"];

/** The ids rows are named by, lowercase: an identifier, a job task's key, a template's `item-type/key`. */
async function readNames(database: Database, table: KeptTable, ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows =
    table === "task_template"
      ? await database
          .selectFrom("task_template")
          .innerJoin("item_type", "item_type.id", "task_template.item_type_id")
          .select(["task_template.id", "item_type.identifier", "task_template.key"])
          .where("task_template.id", "in", ids)
          .execute()
          .then((found) => found.map((row) => ({ id: row.id, name: `${row.identifier}/${row.key}` })))
      : table === "job_task_template"
        ? await database.selectFrom("job_task_template").select(["id", "key as name"]).where("id", "in", ids).execute()
        : await database.selectFrom(table).select(["id", "identifier as name"]).where("id", "in", ids).execute();
  return new Map(rows.map((row) => [row.name.toLowerCase(), row.id]));
}

/** The ids of rows named (as `readNames` names them) in a table. */
async function readIds(database: Database, table: KeptTable, names: readonly string[]): Promise<string[]> {
  if (names.length === 0) return [];
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  const all = await database
    .selectFrom(table as "tax_rate")
    .select("id")
    .execute();
  const named = await readNames(
    database,
    table,
    all.map((row) => row.id),
  );
  return [...named].filter(([name]) => wanted.has(name)).map(([, id]) => id);
}

/** A list with every entry staff edited replaced by the one the database holds, and those it holds but no longer declared added. */
function keepEdited<Entry>(
  declared: readonly Entry[],
  current: readonly Entry[],
  edited: ReadonlySet<string>,
  name: (entry: Entry) => string,
): Entry[] {
  const held = new Map(current.map((entry) => [name(entry).toLowerCase(), entry]));
  const kept = declared.map((entry) =>
    edited.has(name(entry).toLowerCase()) ? held.get(name(entry).toLowerCase())! : entry,
  );
  const names = new Set(declared.map((entry) => name(entry).toLowerCase()));
  return [
    ...kept,
    ...current.filter((entry) => edited.has(name(entry).toLowerCase()) && !names.has(name(entry).toLowerCase())),
  ];
}

/** An item type as the work keeps it: without its usual materials, which are the platform's concern, not the work's. */
function workItemType(itemType: PlatformItemType): ItemTypeConfiguration {
  const work: Partial<PlatformItemType> = { ...itemType };
  delete work.materials;
  return work as ItemTypeConfiguration;
}

/**
 * Writes the work's part of a company's configuration (tax rates, task types and the Roles performing them, item
 * types, job tasks: work-web-library's `writeWorkConfiguration`), all or nothing, leaving what staff edited in the
 * Configuration area (`configuration_edited`) as it is: an edited row keeps its values whatever the configuration
 * says, and stays when left out (an edited task template keeps its whole item type). What is left out but still used
 * is kept and marked retired (`configuration_retired`, from the work's `kept` answer) until it is declared again.
 * `roleIds` gives the Roles' ids by identifier (`role_link`). Writing the same configuration again changes nothing.
 *
 * @example
 * await writePlatformWorkConfiguration(database, configuration, roleIds);
 */
export function writePlatformWorkConfiguration(
  database: Database,
  configuration: PlatformConfiguration,
  roleIds: Readonly<Record<string, string>>,
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const edited = new Map<KeptTable, Set<string>>();
    for (const table of KEPT_TABLES)
      edited.set(
        table,
        new Set((await readNames(transaction, table, [...(await readEditedRows(transaction, table))])).keys()),
      );
    const editedItemTypes = new Set([
      ...edited.get("item_type")!,
      ...[...edited.get("task_template")!].map((name) => name.slice(0, name.indexOf("/"))),
    ]);
    const current = await readWorkConfiguration(transaction, { currency: configuration.company.currency, roleIds });
    const allRoleIds: Record<string, string> = { ...roleIds };
    for (const taskType of current.taskTypes) for (const role of taskType.roles) allRoleIds[role] ??= role;
    const work: WorkConfiguration = {
      taxRates: keepEdited(
        configuration.taxRates,
        current.taxRates,
        edited.get("tax_rate")!,
        (rate) => rate.identifier,
      ),
      defaultTaxRate: configuration.company.defaultTaxRate,
      taskTypes: keepEdited(
        configuration.taskTypes,
        current.taskTypes,
        edited.get("task_type")!,
        (type) => type.identifier,
      ),
      itemTypes: keepEdited(
        configuration.itemTypes.map(workItemType),
        current.itemTypes,
        editedItemTypes,
        (type) => type.identifier,
      ),
      jobTasks: keepEdited(
        configuration.jobTasks,
        current.jobTasks,
        edited.get("job_task_template")!,
        (task) => task.key,
      ),
    };
    const { kept } = await writeWorkConfiguration(transaction, work, { roleIds: allRoleIds });
    for (const table of KEPT_TABLES)
      await writeRetiredRows(
        transaction,
        table,
        await readIds(
          transaction,
          table,
          kept.filter((row) => row.table === table).map((row) => row.identifier),
        ),
      );
  });
}
