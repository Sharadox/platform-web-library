import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobInvoiceSectionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The client whose invoices these are. */
  clientPartyId: Promise<string>;
  /** Their first page (`invoice-list` by customer). */
  invoices: Promise<Page<InvoiceSummary>>;
}
