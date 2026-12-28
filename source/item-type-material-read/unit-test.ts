import { afterAll, beforeAll, expect, test } from "vitest";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { writeItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-write";
import { readItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-read";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

/** Item types as the work keeps them (each with its withdrawal type and unit), for tests that write no configuration. */
const insertItemTypes = (database: TestPlatform["database"], identifiers: string[], taxRateId: string) =>
  inTransaction(database, async (transaction) => {
    const rows = await transaction
      .insertInto("item_type")
      .values(identifiers.map((identifier) => ({ identifier, tax_rate_id: taxRateId })))
      .returning("id")
      .execute();
    const marks = rows.map((row) => ({ item_type_id: row.id }));
    await transaction.insertInto("item_type_withdrawal_service").values(marks).execute();
    await transaction.insertInto("item_type_unit_piece").values(marks).execute();
    return rows.map((row) => row.id);
  });

let platform: TestPlatform;
let curtainId: string;

beforeAll(async () => {
  platform = await createTestPlatform();
  const { id } = await platform.database
    .insertInto("tax_rate")
    .values({ identifier: "standard", basis_points: 2300 })
    .returning("id")
    .executeTakeFirstOrThrow();
  [curtainId] = (await insertItemTypes(platform.database, ["curtain", "blind"], id)) as [string];
  await writeItemTypeMaterials(platform.database, [
    { identifier: "curtain", materials: [{ stockItem: "lin-nat", required: true }, { required: false }] },
    { identifier: "blind", materials: [{ stockItem: "ROL-01", required: true }] },
  ]);
});
afterAll(() => platform.close());

test("reads every item type's usual materials, or one type's, with the catalogue item of the same SKU (case aside)", async () => {
  const { id: linenId } = await createStockItem(
    platform.database,
    { name: "Linen", sku: "LIN-NAT", unit: "meter" },
    { currency: "EUR" },
  );
  expect(await readItemTypeMaterials(platform.database, { itemTypeId: curtainId })).toEqual([
    { itemTypeId: curtainId, itemType: "curtain", position: 0, required: true, sku: "lin-nat", stockItemId: linenId },
    { itemTypeId: curtainId, itemType: "curtain", position: 1, required: false, sku: null, stockItemId: null },
  ]);
  const every = await readItemTypeMaterials(platform.database);
  expect(every.map((material) => [material.itemType, material.stockItemId])).toEqual([
    ["blind", null],
    ["curtain", linenId],
    ["curtain", null],
  ]);
});
