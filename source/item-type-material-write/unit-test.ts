import { afterAll, beforeAll, expect, test } from "vitest";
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

beforeAll(async () => {
  platform = await createTestPlatform();
  const { id } = await platform.database
    .insertInto("tax_rate")
    .values({ identifier: "standard", basis_points: 2300 })
    .returning("id")
    .executeTakeFirstOrThrow();
  await insertItemTypes(platform.database, ["curtain", "cushion", "blind"], id);
});
afterAll(() => platform.close());

const listed = async () =>
  (await readItemTypeMaterials(platform.database)).map(({ itemType, position, required, sku }) => [
    itemType,
    position,
    required,
    sku,
  ]);

test("writes each declared item type's materials in order, replacing what it had; types left out keep theirs", async () => {
  await writeItemTypeMaterials(platform.database, [
    { identifier: "Curtain", materials: [{ stockItem: "LIN-NAT", required: true }, { required: false }] },
    { identifier: "blind", materials: [{ stockItem: "ROL-01", required: false }] },
  ]);
  expect(await listed()).toEqual([
    ["blind", 0, false, "ROL-01"],
    ["curtain", 0, true, "LIN-NAT"],
    ["curtain", 1, false, null],
  ]);
  await writeItemTypeMaterials(platform.database, [
    { identifier: "curtain", materials: [{ stockItem: "VEL-EM", required: false }] },
    { identifier: "cushion" },
  ]);
  expect(await listed()).toEqual([
    ["blind", 0, false, "ROL-01"],
    ["curtain", 0, false, "VEL-EM"],
  ]);
});

test("throws for an item type that isn't there", async () => {
  await expect(writeItemTypeMaterials(platform.database, [{ identifier: "sofa", materials: [] }])).rejects.toThrow(
    /sofa/,
  );
});
