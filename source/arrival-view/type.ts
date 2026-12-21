import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { StockItemName } from "@sharadox/stock-web-library/arrival-form/type";
import type { StorageLocation, SupplierOrder } from "@sharadox/stock-web-library/stock/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { SupplierName } from "@sharadox/platform-web-library/supplier-order-view/type";

export interface ArrivalViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** The orders on their way (`supplier-order-list` of `placed` and `partly-arrived`). */
  orders: Promise<readonly SupplierOrder[]>;
  /** The suppliers' names (none when the account may not read them: the orders show by number). */
  suppliers: Promise<readonly SupplierName[]>;
  /** The catalogue's names and units. */
  stockItems: Promise<readonly StockItemName[]>;
  /** Where arrivals can be put. */
  locations: Promise<readonly StorageLocation[]>;
  perform: PlatformPerform;
}
