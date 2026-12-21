import type { LabelSheetLabel } from "@sharadox/platform-web-library/label-sheet-document/type";
import type { LabelSelection } from "@sharadox/platform-web-library/label-list-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** A label code as typed: `7K3QD9XA` → `7K3Q-D9XA`. */
const typed = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** In the order the ids were given. */
const inOrder = <Row extends { id: string }>(rows: readonly Row[], ids: readonly string[]) =>
  ids.flatMap((id) => rows.filter((row) => row.id === id));

/**
 * The labels of items and storage locations, in the order given, each opening `<siteAddress>/s/<code>` with its code
 * as typed (`7K3Q-D9XA`): an item's with its job's number, the client's surname (a company's whole name) and its
 * description; a location's with its code and its warehouse's words in `locale` (`platform.warehouse.<identifier>`,
 * else the identifier).
 *
 * @example
 * const labels = await readLabels(server, { itemIds: [itemId] }, "pt");
 */
export async function readLabels(
  server: PlatformServer,
  { itemIds = [], storageLocationIds = [] }: LabelSelection,
  locale: string,
): Promise<LabelSheetLabel[]> {
  const { database, siteAddress, configuration } = server;
  const label = (code: string, title: string, lines: string[]): LabelSheetLabel => ({
    address: `${siteAddress}/s/${code}`,
    title,
    lines,
    code: typed(code),
  });
  const items =
    itemIds.length === 0
      ? []
      : await database
          .selectFrom("item")
          .innerJoin("item_label", "item_label.item_id", "item.id")
          .innerJoin("job", "job.id", "item.job_id")
          .innerJoin("party", "party.id", "job.client_party_id")
          .leftJoin("party_company", "party_company.party_id", "party.id")
          .select([
            "item.id",
            "item.description",
            "item_label.code",
            "job.number",
            "party.name",
            "party_company.id as company",
          ])
          .where("item.id", "in", itemIds)
          .execute();
  const locations =
    storageLocationIds.length === 0
      ? []
      : await database
          .selectFrom("storage_location")
          .innerJoin("storage_location_label", "storage_location_label.storage_location_id", "storage_location.id")
          .innerJoin("warehouse", "warehouse.id", "storage_location.warehouse_id")
          .select([
            "storage_location.id",
            "storage_location.code",
            "storage_location_label.code as label",
            "warehouse.identifier",
          ])
          .where("storage_location.id", "in", storageLocationIds)
          .execute();
  const words = configuration.words[locale] ?? {};
  return [
    ...inOrder(items, itemIds).map((item) =>
      label(item.code, item.number, [item.company ? item.name : item.name.split(" ").at(-1)!, item.description]),
    ),
    ...inOrder(locations, storageLocationIds).map((location) =>
      label(location.label, location.code, [words[`platform.warehouse.${location.identifier}`] ?? location.identifier]),
    ),
  ];
}
