import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { StockItem, StorageLocation } from "@sharadox/stock-web-library/stock/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface StockItemViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** The catalogue with its stock (`stock-item-list`). */
  items: Promise<readonly StockItem[]>;
  /** Every storage location (`storage-location-list`), to link each place to its page. */
  locations: Promise<readonly StorageLocation[]>;
  /** Whether the account may delete items (`stock:delete`). */
  mayDelete: Promise<boolean>;
  perform: PlatformPerform;
}
