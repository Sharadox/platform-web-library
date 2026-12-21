import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { StockItemName } from "@sharadox/stock-web-library/arrival-form/type";
import type { StockItem, StorageLocation, SupplierOrder } from "@sharadox/stock-web-library/stock/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A supplier's name (party-web-library's `party-list`). */
export interface SupplierName {
  id: string;
  name: string;
}

export interface SupplierOrderViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** The orders (`supplier-order-list`). */
  orders: Promise<readonly SupplierOrder[]>;
  /** The items below their minimum (`stock-item-list` with `belowMinimum`), for To Order. */
  belowMinimum: Promise<readonly StockItem[]>;
  suppliers: Promise<readonly SupplierName[]>;
  /** The catalogue's names and units. */
  stockItems: Promise<readonly StockItemName[]>;
  locations: Promise<readonly StorageLocation[]>;
  perform: PlatformPerform;
}
