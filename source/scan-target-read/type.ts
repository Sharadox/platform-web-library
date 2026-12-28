import type { StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";

/** What a scanned or typed code names: an item (by its label), a storage location (by its label), or nothing. */
export type ScanTarget =
  { kind: "item"; item: Item } | { kind: "location"; location: StorageLocationStock } | { kind: "none"; code: string };
