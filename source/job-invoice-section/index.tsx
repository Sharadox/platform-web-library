"use client";
import { InvoiceTable } from "@sharadox/invoice-web-library/invoice-table";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { JobInvoiceSectionProperties } from "@sharadox/platform-web-library/job-invoice-section/type";

/** The job's invoices come on one page: there is never a next one. */
const NO_MORE = async (): Promise<Page<InvoiceSummary>> => ({ items: [], nextCursor: null });

/**
 * A job's invoices: invoice-web-library's table of the job's own documents (`job-invoice-list`, all at once), each
 * leading to the Finance area.
 *
 * @example
 * <JobInvoiceSection locale="en" invoices={invoices} />
 */
export function JobInvoiceSection({ locale, invoices }: JobInvoiceSectionProperties) {
  return (
    <div className={styles.section}>
      <InvoiceTable
        locale={locale}
        caption={say(JOB_WORDS.invoice.caption, locale)}
        invoices={invoices}
        readInvoicePage={NO_MORE}
        invoiceHref={(invoice) => `/${locale}/finance?invoice=${invoice.id}`}
      />
    </div>
  );
}
