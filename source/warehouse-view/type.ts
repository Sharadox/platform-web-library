import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Warehouse } from "@sharadox/stock-web-library/stock/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WarehouseViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** Every warehouse with its locations (`warehouse-list`). */
  warehouses: Promise<readonly Warehouse[]>;
  /** Whether the account may delete warehouses and locations (`stock:delete`). */
  mayDelete: Promise<boolean>;
  perform: PlatformPerform;
}
