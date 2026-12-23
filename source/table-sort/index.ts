"use client";
import { useMemo, useState } from "react";
import type { DataTableColumn, DataTableSort } from "@sharadox/interface-web-library/data-table/type";
import type { TableSort } from "@sharadox/platform-web-library/table-sort/type";

/**
 * A table's order, kept here from the start (`first`), so a `DataTable`'s phone sort select shows the order the rows
 * are in instead of its label ("Sort By") again: the rows sorted by the chosen column's `compare`, with `sort` and
 * `onSortChange` for the table.
 *
 * @example
 * const order = useTableSort(rows, columns, { key: "deadline", direction: "ascending" });
 * <DataTable rows={order.rows} sort={order.sort} onSortChange={order.onSortChange} columns={columns} … />
 */
export function useTableSort<Row>(
  rows: readonly Row[] | undefined,
  columns: readonly DataTableColumn<Row>[],
  first: DataTableSort,
): TableSort<Row> {
  const [sort, setSort] = useState(first);
  const compare = columns.find((column) => column.key === sort.key)?.compare;
  const sorted = useMemo(() => {
    if (!rows || !compare) return rows;
    const order = sort.direction === "ascending" ? 1 : -1;
    return rows.toSorted((one, other) => compare(one, other) * order);
  }, [rows, compare, sort.direction]);
  return { rows: sorted, sort, onSortChange: setSort };
}
