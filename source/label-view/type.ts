import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A storage location's label, as `warehouse-label-read` gives it. */
export interface StorageLocationLabel {
  storageLocationId: string;
  labelCode: string;
  /** What its QR code opens. */
  address: string;
  /** The location's code (`F-03`). */
  code: string;
  warehouseIdentifier: string;
}

export interface LabelViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.warehouse.<identifier>`). */
  words: IdentifierWords;
  /** The warehouse's identifier (`warehouse-read`), for the sheet's title. */
  warehouse: Promise<{ identifier: string }>;
  labels: Promise<readonly StorageLocationLabel[]>;
}
