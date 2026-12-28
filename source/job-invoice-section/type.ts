import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobInvoiceSectionProperties {
  locale: PlatformLocale;
  /** The job's own invoices, all on one page (`job-invoice-list`). */
  invoices: Promise<Page<InvoiceSummary>>;
}
