import { sql, type Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Puts the usual materials of new items' types (`itemTypes[].materials`) on their tasks, as `task-material-add`
 * would (taken from stock): for each item among the given tasks, each material whose SKU the catalogue has (case
 * aside), the item's quantity of it, on the item's first task (by position). A material without a SKU, or whose
 * SKU isn't in the catalogue yet, is left out (`item-type-material-list` still shows it). An item whose tasks
 * already have a material gets nothing, so a second call adds nothing. Answers the new `task_material` ids. Run in
 * the transaction that made the tasks (accepting a quotation, applying a change order).
 *
 * @example
 * const taskMaterialIds = await copyItemTypeMaterials(transaction, accepted.taskIds);
 */
export async function copyItemTypeMaterials(
  database: Kysely<PlatformDatabase>,
  taskIds: readonly string[],
): Promise<string[]> {
  if (taskIds.length === 0) return [];
  const rows = await database
    .selectFrom("task_item")
    .innerJoin("task", "task.id", "task_item.task_id")
    .innerJoin("item", "item.id", "task_item.item_id")
    .innerJoin("item_type_material as material", "material.item_type_id", "item.item_type_id")
    .innerJoin("item_type_material_stock_item as named", "named.item_type_material_id", "material.id")
    .innerJoin("stock_item", (join) => join.on(sql<boolean>`lower(stock_item.sku) = lower(named.sku)`))
    .select(["task.id as task_id", "item.id as item_id", "item.quantity", "stock_item.id as stock_item_id"])
    .where("task_item.task_id", "in", taskIds)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom("task_item as other")
            .innerJoin("task_material", "task_material.task_id", "other.task_id")
            .select("task_material.id")
            .whereRef("other.item_id", "=", "item.id"),
        ),
      ),
    )
    .orderBy("item.id")
    .orderBy("task.position")
    .orderBy("task.id")
    .orderBy("material.position")
    .execute();
  const firstTask = new Map<string, string>();
  for (const row of rows) if (!firstTask.has(row.item_id)) firstTask.set(row.item_id, row.task_id);
  const values = rows
    .filter((row) => row.task_id === firstTask.get(row.item_id))
    .map((row) => ({ task_id: row.task_id, stock_item_id: row.stock_item_id, quantity: row.quantity }));
  if (values.length === 0) return [];
  return (await database.insertInto("task_material").values(values).returning("id").execute()).map((row) => row.id);
}
