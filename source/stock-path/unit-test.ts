import { expect, test } from "vitest";
import { STOCK_PATH } from "@sharadox/platform-web-library/stock-path";

test("where the stock's pages are", () => {
  expect(STOCK_PATH.location("pt", "7K3M9QXZ")).toBe("/pt/stock/location/7K3M9QXZ");
  expect(STOCK_PATH.label("en", "0193b6f2-0000-7000-8000-000000000001")).toBe(
    "/en/stock/label/0193b6f2-0000-7000-8000-000000000001",
  );
});
