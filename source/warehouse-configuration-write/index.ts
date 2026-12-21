import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { normalizeAddress } from "@sharadox/party-web-library/address-normalize";
import { createWarehouse } from "@sharadox/stock-web-library/warehouse-create";
import { createStorageLocation } from "@sharadox/stock-web-library/storage-location-create";
import { listWarehouses } from "@sharadox/stock-web-library/warehouse-list";
import { updateWarehouse } from "@sharadox/stock-web-library/warehouse-update";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import { writeRetiredRows } from "@sharadox/platform-web-library/configuration-retired-write";
import { deleteUnusedRows } from "@sharadox/platform-web-library/unused-row-delete";
import type { PlatformAddress, PlatformWarehouse } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

type Database = Kysely<PlatformDatabase>;

/** An address as `address` and `address_line_2` keep it, one text to compare. */
const addressText = ({ line1, line2, postalCode, locality, countryCode }: PlatformAddress) =>
  JSON.stringify([line1, line2 ?? null, postalCode, locality, countryCode]);

/** A warehouse's address as declared (normalized as parties keep addresses), or null. */
const declaredAddress = (address: PlatformAddress | undefined): PlatformAddress | null => {
  if (!address) return null;
  const normalized: Partial<ReturnType<typeof normalizeAddress>> = normalizeAddress(address);
  delete normalized.billing;
  return normalized as PlatformAddress;
};

/** The address a row holds, or null. */
async function readAddress(database: Database, addressId: string | null): Promise<string | null> {
  if (addressId === null) return null;
  const row = await database
    .selectFrom("address")
    .leftJoin("address_line_2", "address_line_2.address_id", "address.id")
    .select(["line_1", "value", "postal_code", "locality", "country_code"])
    .where("address.id", "=", addressId)
    .executeTakeFirstOrThrow();
  return addressText({
    line1: row.line_1,
    ...(row.value === null ? {} : { line2: row.value }),
    postalCode: row.postal_code,
    locality: row.locality,
    countryCode: row.country_code,
  });
}

/** A new `address` row (and its second line) for a declared address. */
async function createAddress(database: Database, address: PlatformAddress): Promise<string> {
  const { id } = await database
    .insertInto("address")
    .values({
      line_1: address.line1,
      postal_code: address.postalCode,
      locality: address.locality,
      country_code: address.countryCode,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  if (address.line2)
    await database.insertInto("address_line_2").values({ address_id: id, value: address.line2 }).execute();
  return id;
}

/**
 * Keeps the stock's warehouses and storage locations in step with the configuration's `warehouses`, all or nothing:
 * each warehouse by identifier, made with its address and locations when missing; a location declared and missing is
 * added; a changed address gets a new `address` row (the old one goes in the daily `deleteUnusedAddresses`). A
 * location or warehouse left out is deleted, unless stock or another row uses it: then it is kept and marked retired
 * (`configuration_retired`) until it is declared again. A warehouse or location staff edited (`configuration_edited`)
 * is never changed or deleted. Writing the same warehouses again changes nothing.
 *
 * @example
 * await writeWarehouses(database, configuration.warehouses);
 */
export function writeWarehouses(database: Database, warehouses: readonly PlatformWarehouse[]): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const editedWarehouses = await readEditedRows(transaction, "warehouse");
    const editedLocations = await readEditedRows(transaction, "storage_location");
    const existing = new Map(
      (await listWarehouses(transaction)).map((warehouse) => [warehouse.identifier.toLowerCase(), warehouse]),
    );
    const declared = new Map(warehouses.map((warehouse) => [warehouse.identifier.toLowerCase(), warehouse]));
    const retiredWarehouses: string[] = [];
    const retiredLocations: string[] = [];
    for (const warehouse of warehouses) {
      const address = declaredAddress(warehouse.address);
      if (!existing.has(warehouse.identifier.toLowerCase()))
        await createWarehouse(transaction, {
          identifier: warehouse.identifier,
          ...(address ? { addressId: await createAddress(transaction, address) } : {}),
          locations: warehouse.locations,
        });
    }
    for (const [identifier, current] of existing) {
      const wanted = declared.get(identifier);
      const codes = new Set((wanted?.locations ?? []).map((code) => code.toUpperCase()));
      let remaining = 0;
      for (const location of current.locations) {
        if (codes.delete(location.code.toUpperCase())) continue;
        if (
          editedLocations.has(location.id) ||
          !(await deleteUnusedRows(transaction, "storage_location", { id: location.id }))
        ) {
          remaining += 1;
          if (!editedLocations.has(location.id)) retiredLocations.push(location.id);
        }
      }
      if (editedWarehouses.has(current.id)) continue;
      if (wanted) {
        for (const code of wanted.locations)
          if (codes.has(code.toUpperCase()))
            await createStorageLocation(transaction, { warehouseId: current.id, code });
        const address = declaredAddress(wanted.address);
        if ((await readAddress(transaction, current.addressId)) !== (address && addressText(address)))
          await updateWarehouse(transaction, {
            warehouseId: current.id,
            addressId: address ? await createAddress(transaction, address) : null,
          });
      } else if (remaining > 0 || !(await deleteUnusedRows(transaction, "warehouse", { id: current.id })))
        retiredWarehouses.push(current.id);
    }
    await writeRetiredRows(transaction, "warehouse", retiredWarehouses);
    await writeRetiredRows(transaction, "storage_location", retiredLocations);
  });
}
