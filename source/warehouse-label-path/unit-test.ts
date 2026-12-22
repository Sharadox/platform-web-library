import { expect, test } from "vitest";
import { warehouseLabelPath } from "@sharadox/platform-web-library/warehouse-label-path";

test("where a warehouse's label sheet is", () => {
  expect(warehouseLabelPath("en", "0193b6f2-0000-7000-8000-000000000001")).toBe(
    "/en/stock/label/0193b6f2-0000-7000-8000-000000000001",
  );
});
