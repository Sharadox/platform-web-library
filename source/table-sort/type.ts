import type { DataTableSort } from "@sharadox/interface-web-library/data-table/type";

/** A table's rows in their order, and the order for the table to show and change. */
export interface TableSort<Row> {
  /** The rows in order (undefined while on their way). */
  rows: readonly Row[] | undefined;
  sort: DataTableSort;
  onSortChange: (sort: DataTableSort) => void;
}
