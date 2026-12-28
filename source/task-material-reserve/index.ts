import { sql, type Kysely } from "kysely";
import { createStockReservation } from "@sharadox/stock-web-library/stock-reservation-create";
import { readStockLevels } from "@sharadox/stock-web-library/stock-level-read";
import type { StockDatabase } from "@sharadox/stock-web-library/stock-database/type";
import type { StockOptions } from "@sharadox/stock-web-library/stock/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Quantities are `numeric(12, 3)`: counted in thousandths, so text decimals never round wrong. */
const thousandths = (quantity: string | number) => Math.round(Number(quantity) * 1000);

/**
 * Sets the stock that is there aside for the items whose open tasks need it (their `task_material`, bought for them
 * or taken from stock), as `item_stock_reservation`s: for each stock item given, each item's need not yet reserved,
 * the oldest need first, never more than is free (on hand less every open reservation). An item's task finished or
 * canceled needs nothing more. A job's own tasks have no item to reserve for, so they reserve nothing. The flow runs
 * it when goods arrive (`arrival-recorded`); calling it again sets nothing more aside.
 *
 * @example
 * await reserveTaskMaterials(transaction, [stockItemId], options.stock);
 */
export async function reserveTaskMaterials(
  database: Kysely<PlatformDatabase>,
  stockItemIds: readonly string[],
  options: Pick<StockOptions, "onEvent">,
): Promise<void> {
  const stock = database as unknown as Kysely<StockDatabase>;
  for (const stockItemId of new Set(stockItemIds)) {
    const needs = await database
      .selectFrom("task_material as material")
      .innerJoin("task_item", "task_item.task_id", "material.task_id")
      .select((expression) => [
        "task_item.item_id",
        sql<string>`sum(${expression.ref("material.quantity")})`.as("needed"),
        sql<string>`min(${expression.ref("material.id")}::text)`.as("oldest"),
      ])
      .where("material.stock_item_id", "=", stockItemId)
      .where(({ not, exists, selectFrom, or }) =>
        not(
          or([
            exists(selectFrom("task_finished").whereRef("task_finished.task_id", "=", "material.task_id")),
            exists(selectFrom("task_canceled").whereRef("task_canceled.task_id", "=", "material.task_id")),
          ]),
        ),
      )
      .groupBy("task_item.item_id")
      .orderBy("oldest")
      .execute();
    if (needs.length === 0) continue;
    const reserved = await database
      .selectFrom("item_stock_reservation as link")
      .innerJoin("stock_reservation as reservation", "reservation.id", "link.stock_reservation_id")
      .select(["link.item_id", "reservation.quantity"])
      .where("reservation.stock_item_id", "=", stockItemId)
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom("stock_reservation_released as released").whereRef(
              "released.stock_reservation_id",
              "=",
              "reservation.id",
            ),
          ),
        ),
      )
      .execute();
    let free = thousandths((await readStockLevels(stock, [stockItemId]))[stockItemId]!.free);
    for (const need of needs) {
      const held = reserved
        .filter((row) => row.item_id === need.item_id)
        .reduce((sum, row) => sum + thousandths(row.quantity), 0);
      const quantity = Math.min(thousandths(need.needed) - held, free);
      if (quantity <= 0) continue;
      const reservation = await createStockReservation(stock, { stockItemId, quantity: quantity / 1000 }, options);
      await database
        .insertInto("item_stock_reservation")
        .values({ item_id: need.item_id, stock_reservation_id: reservation.id })
        .execute();
      free -= quantity;
    }
  }
}
