import { afterAll, beforeAll, expect, test } from "vitest";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { readStockUnits } from "@sharadox/platform-web-library/stock-unit-read";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("reads each stock item's unit, leaving out ids of none, and nothing for no ids", async () => {
  const options = { currency: "EUR" };
  const linen = await createStockItem(platform.database, { name: "Linen", sku: "LIN", unit: "meter" }, options);
  const foam = await createStockItem(platform.database, { name: "Foam", sku: "FOAM", unit: "square-meter" }, options);
  const units = await readStockUnits(platform.database, [linen.id, foam.id, "0195f2a4-0000-7000-8000-000000000001"]);
  expect(Object.fromEntries(units)).toEqual({ [linen.id]: "meter", [foam.id]: "square-meter" });
  expect((await readStockUnits(platform.database, [])).size).toBe(0);
});
