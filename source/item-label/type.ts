import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ItemLabelProperties {
  locale: PlatformLocale;
  /** The item's job: its number goes on the label. */
  job: Promise<{ number: string }>;
  item: Promise<Item>;
  /** The job's client: their surname goes on the label; null when the account may not read the client. */
  client: Promise<Pick<JobClient, "name"> | null>;
  /** The platform's own address, which the QR code leads to (`/s/<code>`). */
  siteAddress: string;
}
