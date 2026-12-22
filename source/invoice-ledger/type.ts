import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceListInput } from "@sharadox/invoice-web-library/invoice-list/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface InvoiceLedgerProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The first page (`invoice-list` with `filter`), on its way. */
  invoices: Promise<Page<InvoiceSummary>>;
  /** The list's filter, read again for each next page. */
  filter: Omit<InvoiceListInput, "cursor">;
  /** The clients' names by Party id. */
  names: Promise<Readonly<Record<string, string>>>;
  /** What the table holds; the invoice words' Invoices unless told. */
  caption?: string;
  /** What an empty list says instead of the table (none: the table's own empty state). */
  empty?: { title: string; text: string };
}
