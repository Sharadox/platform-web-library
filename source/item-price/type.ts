import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ItemPriceProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  currency: string;
  item: Promise<Item>;
  /** The job's totals (`job-total-read`), or null while an item has no price: the item's line from them. */
  totals: Promise<JobTotals | null>;
  /** Whether the account may change prices and discounts (`price:write`). */
  mayWrite: Promise<boolean>;
}
