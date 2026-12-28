import { sql, type Kysely } from "kysely";
import { readStockLevels } from "@sharadox/stock-web-library/stock-level-read";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import { readStockUnits } from "@sharadox/platform-web-library/stock-unit-read";
import type { TaskMaterial } from "@sharadox/platform-web-library/task-material-read/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Quantities are `numeric(12, 3)`: compared in thousandths, so text decimals never round wrong. */
const thousandths = (quantity: string | number) => Math.round(Number(quantity) * 1000);

/**
 * The materials the given tasks need (`task_material`), oldest first, each with its stock item, whether it is there
 * and where (no costs): one bought for the task (`task_material_line`) is its supplier order line's `pending`,
 * `partly-arrived` or `arrived` (with the order's expected day until it all arrived); one taken from stock is
 * `in-stock` while the free stock (on hand less the open reservations of other items) covers it, else `short`. The
 * feed's material blockers (`readOutsideBlockers`) and `task-material-list` read it alike.
 *
 * @example
 * const materials = await readTaskMaterials(database, [taskId]); // [{ name: "Linen", state: "in-stock", places: [...] }]
 */
export async function readTaskMaterials(
  database: Kysely<PlatformDatabase>,
  taskIds: readonly string[],
): Promise<TaskMaterial[]> {
  const places = await readTaskPlaces(database, taskIds);
  if (places.size === 0) return [];
  const rows = await database
    .selectFrom("task_material as material")
    .innerJoin("stock_item", "stock_item.id", "material.stock_item_id")
    .leftJoin("task_material_line as bought", "bought.task_material_id", "material.id")
    .leftJoin("supplier_order_line as line", "line.id", "bought.supplier_order_line_id")
    .leftJoin("supplier_order_expected as expected", "expected.supplier_order_id", "line.supplier_order_id")
    .select((expression) => [
      "material.id",
      "material.task_id",
      "material.stock_item_id",
      "material.quantity",
      "stock_item.name",
      "stock_item.sku",
      "bought.supplier_order_line_id",
      "line.quantity as line_quantity",
      sql<string | null>`to_char(${expression.ref("expected.date")}, 'YYYY-MM-DD')`.as("expected_on"),
      expression
        .selectFrom("supplier_order_line_arrived as arrived")
        .select(sql<string>`coalesce(sum(arrived.quantity), 0)`.as("arrived"))
        .whereRef("arrived.supplier_order_line_id", "=", "line.id")
        .as("arrived"),
    ])
    .where("material.task_id", "in", [...places.keys()])
    .orderBy("material.id")
    .execute();
  if (rows.length === 0) return [];
  const stockItemIds = [...new Set(rows.map((row) => row.stock_item_id))];
  const levels = await readStockLevels(database, stockItemIds);
  const units = await readStockUnits(database, stockItemIds);
  const reserved = await database
    .selectFrom("stock_reservation as reservation")
    .leftJoin("item_stock_reservation as link", "link.stock_reservation_id", "reservation.id")
    .select(["reservation.stock_item_id", "reservation.quantity", "link.item_id"])
    .where("reservation.stock_item_id", "in", stockItemIds)
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("stock_reservation_released as released")
            .whereRef("released.stock_reservation_id", "=", "reservation.id"),
        ),
      ),
    )
    .execute();
  return rows.map((row) => {
    const place = places.get(row.task_id)!;
    const level = levels[row.stock_item_id]!;
    const onHand = thousandths(level.onHand);
    let state: TaskMaterial["state"];
    let expectedOn: string | null = null;
    if (row.supplier_order_line_id) {
      const arrived = thousandths(row.arrived!);
      const ordered = thousandths(row.line_quantity!);
      state = arrived >= ordered ? "arrived" : arrived > 0 ? "partly-arrived" : "pending";
      if (state !== "arrived") expectedOn = row.expected_on;
    } else {
      const others = reserved
        .filter(
          (reservation) =>
            reservation.stock_item_id === row.stock_item_id && (!place.itemId || reservation.item_id !== place.itemId),
        )
        .reduce((sum, reservation) => sum + thousandths(reservation.quantity), 0);
      state = onHand - others >= thousandths(row.quantity) ? "in-stock" : "short";
    }
    return {
      id: row.id,
      taskId: row.task_id,
      itemId: place.itemId,
      jobId: place.jobId,
      stockItemId: row.stock_item_id,
      name: row.name,
      sku: row.sku,
      unit: units.get(row.stock_item_id)!,
      quantity: Number(row.quantity),
      supplierOrderLineId: row.supplier_order_line_id,
      state,
      expectedOn,
      places: level.places,
    };
  });
}
