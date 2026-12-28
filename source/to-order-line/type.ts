import type { Money } from "@sharadox/money-web-library/money/type";
import type { StockUnit } from "@sharadox/stock-web-library/stock/type";

/** Why something is to be ordered: below its minimum, or a job's material not yet ordered. */
export type ToOrderReason = { kind: "minimum" } | { kind: "job"; jobNumber: string };

/** One thing to order: the stock item, how much, from whom (null: no supplier's price yet) and why. */
export interface ToOrderLine {
  stockItemId: string;
  name: string;
  sku: string;
  unit: StockUnit;
  quantity: number;
  supplierPartyId: string | null;
  /** The supplier's price of one unit, before tax. */
  unitCost: Money | null;
  reason: ToOrderReason;
}
