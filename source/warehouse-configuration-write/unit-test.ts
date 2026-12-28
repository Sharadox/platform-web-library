import { afterAll, beforeAll, expect, test } from "vitest";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { adjustStock } from "@sharadox/stock-web-library/stock-adjust";
import { listWarehouses } from "@sharadox/stock-web-library/warehouse-list";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformWarehouse } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const ADDRESS = {
  line1: "Rua do Comércio 1",
  line2: "Armazém 2",
  postalCode: "8135-000",
  locality: "Almancil",
  countryCode: "pt",
};
const WAREHOUSES: PlatformWarehouse[] = [
  { identifier: "workshop", address: ADDRESS, locations: ["A-01", "A-02"] },
  { identifier: "store", locations: ["S-01"] },
];

/** Every warehouse with its address's first and second lines and its locations' codes. */
const read = async () => {
  const warehouses = await listWarehouses(platform.database);
  return Promise.all(
    warehouses.map(async (warehouse) => {
      const address =
        warehouse.addressId &&
        (await platform.database
          .selectFrom("address")
          .leftJoin("address_line_2", "address_line_2.address_id", "address.id")
          .select(["line_1", "value as line_2", "country_code"])
          .where("address.id", "=", warehouse.addressId)
          .executeTakeFirstOrThrow());
      return {
        identifier: warehouse.identifier,
        address,
        locations: warehouse.locations.map((location) => location.code),
      };
    }),
  );
};
const updated = async () =>
  (await platform.database.selectFrom("warehouse").select("id").where("last_updated_at", "is not", null).execute())
    .length +
  (
    await platform.database
      .selectFrom("storage_location")
      .select("id")
      .where("last_updated_at", "is not", null)
      .execute()
  ).length;
const retired = () =>
  platform.database
    .selectFrom("configuration_retired")
    .select(["table_name", "row_id"])
    .orderBy("table_name")
    .execute();
const idOf = async (table: "warehouse" | "storage_location", column: "identifier" | "code", value: string) =>
  (
    await platform.database
      .selectFrom(table as "warehouse")
      .select("id")
      .where(column as "identifier", "=", value)
      .executeTakeFirstOrThrow()
  ).id;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("creates each warehouse with its address and locations; again, it changes nothing", async () => {
  await writeWarehouses(platform.database, WAREHOUSES);
  await writeWarehouses(platform.database, WAREHOUSES);
  expect(await read()).toEqual([
    { identifier: "store", address: null, locations: ["S-01"] },
    {
      identifier: "workshop",
      address: { line_1: "Rua do Comércio 1", line_2: "Armazém 2", country_code: "PT" },
      locations: ["A-01", "A-02"],
    },
  ]);
  expect(await updated()).toBe(0);
  expect(await platform.database.selectFrom("address").select("id").execute()).toHaveLength(1);
});

test("adds locations, gives a changed address a new row, takes an address away, and deletes what nothing uses", async () => {
  await writeWarehouses(platform.database, [
    { identifier: "workshop", locations: ["A-02", "A-03"] },
    { identifier: "store", address: { ...ADDRESS, line2: undefined, line1: "Rua Nova 2" }, locations: ["S-01"] },
    { identifier: "garage", locations: [] },
  ]);
  expect(await read()).toEqual([
    { identifier: "garage", address: null, locations: [] },
    { identifier: "store", address: { line_1: "Rua Nova 2", line_2: null, country_code: "PT" }, locations: ["S-01"] },
    { identifier: "workshop", address: null, locations: ["A-02", "A-03"] },
  ]);
  await writeWarehouses(platform.database, [
    { identifier: "workshop", locations: ["A-02", "A-03"] },
    { identifier: "store", locations: ["S-01"] },
  ]);
  expect((await read()).map((warehouse) => warehouse.identifier)).toEqual(["store", "workshop"]);
  expect(await retired()).toEqual([]);
});

test("keeps what stock is kept at, retired until declared again", async () => {
  const { database } = platform;
  const shelf = await idOf("storage_location", "code", "S-01");
  const linen = await createStockItem(database, { name: "Linen", sku: "LIN", unit: "meter" }, { currency: "EUR" });
  await adjustStock(database, { stockItemId: linen.id, storageLocationId: shelf, counted: 5, reason: "Counted." });
  await writeWarehouses(database, [{ identifier: "workshop", locations: ["A-02", "A-03"] }]);
  const store = await idOf("warehouse", "identifier", "store");
  expect(await retired()).toEqual([
    { table_name: "storage_location", row_id: shelf },
    { table_name: "warehouse", row_id: store },
  ]);
  expect((await read()).map((warehouse) => warehouse.identifier)).toEqual(["store", "workshop"]);
  await writeWarehouses(database, [
    { identifier: "workshop", locations: ["A-02", "A-03"] },
    { identifier: "store", locations: ["S-01"] },
  ]);
  expect(await retired()).toEqual([]);
});

test("never changes or deletes a warehouse or a location staff edited, its other locations kept in step", async () => {
  const { database } = platform;
  const workshop = await idOf("warehouse", "identifier", "workshop");
  const shelf = await idOf("storage_location", "code", "A-02");
  await database
    .insertInto("configuration_edited")
    .values([
      { table_name: "warehouse", row_id: workshop },
      { table_name: "storage_location", row_id: shelf },
    ])
    .execute();
  await writeWarehouses(database, [
    { identifier: "workshop", address: ADDRESS, locations: [] },
    { identifier: "store", locations: ["S-01"] },
  ]);
  expect(await read()).toEqual([
    { identifier: "store", address: null, locations: ["S-01"] },
    { identifier: "workshop", address: null, locations: ["A-02"] },
  ]);
  await writeWarehouses(database, [{ identifier: "store", locations: ["S-01"] }]);
  expect(await read()).toContainEqual({ identifier: "workshop", address: null, locations: ["A-02"] });
});
