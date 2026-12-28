import type { Kysely } from "kysely";
import type { StockUnit } from "@sharadox/stock-web-library/stock/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Each stock unit's type table. */
const UNIT_TABLES = {
  meter: "stock_item_unit_meter",
  "square-meter": "stock_item_unit_square_meter",
  piece: "stock_item_unit_piece",
  kilogram: "stock_item_unit_kilogram",
} as const satisfies Record<StockUnit, string>;

/**
 * Each stock item's unit (exactly one each, from stock-web-library's type tables), by stock item id; ids of no stock
 * item are left out.
 *
 * @example
 * const units = await readStockUnits(database, [linenId]); // Map { linenId => "meter" }
 */
export async function readStockUnits(
  database: Kysely<PlatformDatabase>,
  stockItemIds: readonly string[],
): Promise<Map<string, StockUnit>> {
  const units = new Map<string, StockUnit>();
  if (stockItemIds.length === 0) return units;
  for (const [unit, table] of Object.entries(UNIT_TABLES) as [StockUnit, (typeof UNIT_TABLES)[StockUnit]][])
    for (const { stock_item_id } of await database
      .selectFrom(table)
      .select("stock_item_id")
      .where("stock_item_id", "in", stockItemIds)
      .execute())
      units.set(stock_item_id, unit);
  return units;
}
