import type { StockItem } from "@sharadox/stock-web-library/stock/type";
import type { ToOrderLine } from "@sharadox/platform-web-library/to-order-line/type";

/** Rounded up: whole pieces, or three decimals (what the stock keeps). */
const roundUp = (quantity: number, unit: StockItem["unit"]) =>
  unit === "piece" ? Math.ceil(quantity) : Math.ceil(Math.round(quantity * 1e6) / 1e3) / 1e3;

/**
 * What to order for the items whose free stock is below their minimum: enough to reach it, from the supplier with the
 * lowest price (none when no supplier's price is known yet).
 *
 * @example
 * toOrderLines(items); // [{ stockItemId, quantity: 11.5, supplierPartyId, unitCost, reason: { kind: "minimum" } }]
 */
export function toOrderLines(items: readonly StockItem[]): ToOrderLine[] {
  return items.flatMap((item): ToOrderLine[] => {
    if (item.minimum === null || item.level.free >= item.minimum) return [];
    const [cheapest] = [...item.suppliers].sort((first, second) => first.unitCost.amount - second.unitCost.amount);
    return [
      {
        stockItemId: item.id,
        name: item.name,
        sku: item.sku,
        unit: item.unit,
        quantity: roundUp(item.minimum - item.level.free, item.unit),
        supplierPartyId: cheapest?.supplierPartyId ?? null,
        unitCost: cheapest?.unitCost ?? null,
        reason: { kind: "minimum" },
      },
    ];
  });
}
