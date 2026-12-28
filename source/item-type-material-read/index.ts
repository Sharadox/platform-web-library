import { sql, type Kysely } from "kysely";
import type { ItemTypeMaterial } from "@sharadox/platform-web-library/item-type-material-read/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The materials item types usually need (every type's, or one's), by item type identifier then position: whether
 * each is required, its SKU, and the catalogue item of that SKU (case aside) once there is one.
 *
 * @example
 * const materials = await readItemTypeMaterials(database, { itemTypeId }); // [{ sku: "LIN-NAT", stockItemId, required: true, … }]
 */
export async function readItemTypeMaterials(
  database: Kysely<PlatformDatabase>,
  { itemTypeId }: { itemTypeId?: string } = {},
): Promise<ItemTypeMaterial[]> {
  let query = database
    .selectFrom("item_type_material as material")
    .innerJoin("item_type", "item_type.id", "material.item_type_id")
    .leftJoin("item_type_material_stock_item as named", "named.item_type_material_id", "material.id")
    .leftJoin("stock_item", (join) => join.on(sql<boolean>`lower(stock_item.sku) = lower(named.sku)`))
    .select((expression) => [
      "material.item_type_id",
      "item_type.identifier",
      "material.position",
      "named.sku",
      "stock_item.id as stock_item_id",
      expression
        .exists(
          expression
            .selectFrom("item_type_material_required as required")
            .whereRef("required.item_type_material_id", "=", "material.id"),
        )
        .as("required"),
    ])
    .orderBy("item_type.identifier")
    .orderBy("material.position");
  if (itemTypeId !== undefined) query = query.where("material.item_type_id", "=", itemTypeId);
  return (await query.execute()).map((row) => ({
    itemTypeId: row.item_type_id,
    itemType: row.identifier,
    position: row.position,
    required: row.required === true,
    sku: row.sku,
    stockItemId: row.stock_item_id,
  }));
}
