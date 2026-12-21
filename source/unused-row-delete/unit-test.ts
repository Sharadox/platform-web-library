import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createWarehouse } from "@sharadox/stock-web-library/warehouse-create";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { adjustStock } from "@sharadox/stock-web-library/stock-adjust";
import { deleteUnusedRows } from "@sharadox/platform-web-library/unused-row-delete";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("deletes a row nothing keeps, and keeps one a key holds without spoiling the transaction", async () => {
  const empty = await createWarehouse(platform.database, { identifier: "empty" });
  const used = await createWarehouse(platform.database, { identifier: "used", locations: ["A-01"] });
  const location = await platform.database
    .selectFrom("storage_location")
    .select("id")
    .where("warehouse_id", "=", used)
    .executeTakeFirstOrThrow();
  const stockItem = await createStockItem(
    platform.database,
    { name: "Linen", sku: "LIN", unit: "meter" },
    { currency: "EUR" },
  );
  await adjustStock(platform.database, {
    stockItemId: stockItem.id,
    storageLocationId: location.id,
    counted: 5,
    reason: "Counted.",
  });
  const answers = await inTransaction(platform.database, async (transaction) => [
    await deleteUnusedRows(transaction, "storage_location", { id: location.id }),
    await deleteUnusedRows(transaction, "warehouse", { id: empty }),
    await transaction.selectFrom("warehouse").select("identifier").execute(),
  ]);
  expect(answers).toEqual([false, true, [{ identifier: "used" }]]);
});

test("deletes every row of a table, or none when one is kept", async () => {
  expect(await deleteUnusedRows(platform.database, "storage_location")).toBe(false);
  expect(await platform.database.selectFrom("storage_location").select("id").execute()).toHaveLength(1);
  expect(await deleteUnusedRows(platform.database, "stock_movement")).toBe(true);
  expect(await platform.database.selectFrom("stock_movement").select("id").execute()).toEqual([]);
});

test("passes other errors on", async () => {
  await expect(deleteUnusedRows(platform.database, "no_such_table")).rejects.toThrow();
});
