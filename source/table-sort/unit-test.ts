// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { useTableSort } from "@sharadox/platform-web-library/table-sort";
import type { DataTableColumn } from "@sharadox/interface-web-library/data-table/type";

const columns: DataTableColumn<number>[] = [
  { key: "value", label: "Value", cell: String, sortable: true, compare: (one, other) => one - other },
  { key: "plain", label: "Plain", cell: String },
];

test("the rows in the first order, then in the one chosen; a column without compare keeps them as they came", () => {
  const { result } = renderHook(() => useTableSort([2, 3, 1], columns, { key: "value", direction: "ascending" }));
  expect(result.current.rows).toEqual([1, 2, 3]);
  expect(result.current.sort).toEqual({ key: "value", direction: "ascending" });
  act(() => result.current.onSortChange({ key: "value", direction: "descending" }));
  expect(result.current.rows).toEqual([3, 2, 1]);
  act(() => result.current.onSortChange({ key: "plain", direction: "ascending" }));
  expect(result.current.rows).toEqual([2, 3, 1]);
});

test("no rows yet stay none", () => {
  const { result } = renderHook(() => useTableSort(undefined, columns, { key: "value", direction: "ascending" }));
  expect(result.current.rows).toBeUndefined();
});
