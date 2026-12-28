import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface DraftInvoiceRecordProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`): the document's date by default, and its latest. */
  today: string;
  /** To Invoice's drafts (`invoice-list` with the state `draft`), on their way. */
  invoices: Promise<Page<InvoiceSummary>>;
  /** The clients' names by Party id. */
  names: Promise<Readonly<Record<string, string>>>;
  /** Whether the account may record documents (`invoice:create`). */
  allowed: Promise<boolean>;
}
