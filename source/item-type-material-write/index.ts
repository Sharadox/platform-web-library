import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { PlatformItemType } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Makes each declared item type's usual materials exactly the configuration's (`itemTypes[].materials`, in order:
 * whether each is required, and its catalogue item's SKU when it names one); a type without `materials` has none.
 * Item types left out of the configuration (retired, still used) keep theirs. Throws for an item type that isn't
 * there (`writePlatformWorkConfiguration` writes them first).
 *
 * @example
 * await writeItemTypeMaterials(database, [{ identifier: "curtain", materials: [{ stockItem: "LIN-NAT", required: true }] }]);
 */
export function writeItemTypeMaterials(
  database: Kysely<PlatformDatabase>,
  itemTypes: readonly Pick<PlatformItemType, "identifier" | "materials">[],
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    for (const itemType of itemTypes) {
      const found = await transaction
        .selectFrom("item_type")
        .select("id")
        .where(sql<boolean>`lower(identifier) = lower(${itemType.identifier})`)
        .executeTakeFirst();
      if (!found) throw new Error(`the item type "${itemType.identifier}" is not there`);
      await transaction.deleteFrom("item_type_material").where("item_type_id", "=", found.id).execute();
      for (const [position, material] of (itemType.materials ?? []).entries()) {
        const { id } = await transaction
          .insertInto("item_type_material")
          .values({ item_type_id: found.id, position })
          .returning("id")
          .executeTakeFirstOrThrow();
        if (material.required)
          await transaction.insertInto("item_type_material_required").values({ item_type_material_id: id }).execute();
        if (material.stockItem !== undefined)
          await transaction
            .insertInto("item_type_material_stock_item")
            .values({ item_type_material_id: id, sku: material.stockItem })
            .execute();
      }
    }
  });
}
