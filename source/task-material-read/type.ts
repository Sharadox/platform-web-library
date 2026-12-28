import type { StockPlace, StockUnit } from "@sharadox/stock-web-library/stock/type";
import type { MaterialArrival } from "@sharadox/platform-web-library/material-location/type";

/** A material a task needs (`task_material`): what, how much, whether it is there, and where (no costs). */
export interface TaskMaterial {
  id: string;
  taskId: string;
  /** The task's item, or null for a job task. */
  itemId: string | null;
  jobId: string;
  stockItemId: string;
  name: string;
  sku: string;
  unit: StockUnit;
  quantity: number;
  /** The supplier order line it is bought on (`task_material_line`), else null: taken from stock. */
  supplierOrderLineId: string | null;
  /** Bought: its line's `pending`, `partly-arrived` or `arrived`; from stock: `in-stock` or `short`. */
  state: MaterialArrival;
  /** The day the line's order is expected (`yyyy-mm-dd`) while it hasn't all arrived. */
  expectedOn: string | null;
  /** Where the stock item is now, by warehouse and location code. */
  places: StockPlace[];
}
