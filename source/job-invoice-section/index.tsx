"use client";
import { use, useCallback, useMemo } from "react";
import { InvoiceTable } from "@sharadox/invoice-web-library/invoice-table";
import { readThrough } from "@sharadox/platform-web-library/job-read";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { JobInvoiceSectionProperties } from "@sharadox/platform-web-library/job-invoice-section/type";

/**
 * A job's invoices: invoice-web-library's table of the client's documents (`invoice-list` by customer, paged), each
 * leading to the Finance area, with a line saying they are the client's, of every job: no operation lists one job's
 * invoices yet (`job_invoice` is the platform's link).
 *
 * @example
 * <JobInvoiceSection locale="en" perform={perform} clientPartyId={clientPartyId} invoices={invoices} />
 */
export function JobInvoiceSection({ locale, perform, clientPartyId, invoices }: JobInvoiceSectionProperties) {
  const customerPartyId = use(clientPartyId);
  const read = useMemo(() => readThrough(perform), [perform]);
  const readInvoicePage = useCallback(
    (cursor: string) => read<Page<InvoiceSummary>>("invoice-list", { customerPartyId, cursor }),
    [read, customerPartyId],
  );
  return (
    <div className={styles.section}>
      <p className={styles.note}>{say(JOB_WORDS.invoice.scope, locale)}</p>
      <InvoiceTable
        locale={locale}
        caption={say(JOB_WORDS.invoice.caption, locale)}
        invoices={invoices}
        readInvoicePage={readInvoicePage}
        invoiceHref={(invoice) => `/${locale}/finance?invoice=${invoice.id}`}
      />
    </div>
  );
}
