import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkQuotationViewProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The quotation (`quotation-read`), on its way. */
  quotation: Promise<Quotation>;
  /** Where the terms are read when the quotation carries none of its own (the site's terms page). */
  termsHref?: string;
}
