import type { ReactNode } from "react";
import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { StockItem, StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface LocationViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** The location and what is there (`storage-location-read` by its label's code), null when no shelf has it. */
  location: Promise<StorageLocationStock | null>;
  /** The catalogue with where each item is, for Move Here (`stock-item-list`). */
  stockItems: Promise<readonly StockItem[]>;
  /** Whether the account may move stock (`stock:write`). */
  mayMove: Promise<boolean>;
  perform: PlatformPerform;
  /** The platform's pieces about this location, below it (the clients' pieces kept there). */
  children?: ReactNode;
}
