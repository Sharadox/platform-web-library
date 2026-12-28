import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One item's label: its code (the item's `labelCode`), its big title (the job's number) and the words under it. */
export interface ItemLabel {
  labelCode: string;
  title: string;
  /** The client's surname and the item, for example. */
  subtitle?: string;
}

export interface LabelSheetProperties {
  locale: PlatformLocale;
  /** The platform's own address (`https://platform.example.com`): each QR code holds `<it>/s/<labelCode>`. */
  siteAddress: string;
  labels: readonly ItemLabel[];
  /** The sheet's heading on screen; not printed. */
  title?: string;
}
