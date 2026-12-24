import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type { QuotationEditorItemType } from "@sharadox/work-web-library/quotation-editor/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobQuotationSectionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The company's currency. */
  currency: string;
  /** How many days a new version is valid (the configuration's `quotation.validityDays`). */
  validityDays: number;
  job: Promise<Job>;
  /** Its versions, newest first (`quotation-list`). */
  quotations: Promise<QuotationSummary[]>;
  items: Promise<Item[]>;
  totals: Promise<JobTotals | null>;
  /** The item types Add Item offers, named. */
  itemTypes: Promise<readonly QuotationEditorItemType[]>;
  /** Whether the account may change quotations (`quotation:write`: send, withdraw, edit the lines). */
  mayWrite: Promise<boolean>;
  /** How document numbers are written (`PlatformScreen`'s `numberingStyle`): their full names unless told. */
  numberingStyle?: NumberingStyle;
}
