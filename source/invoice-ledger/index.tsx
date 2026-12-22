"use client";
import { Suspense, use } from "react";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { InvoiceTable } from "@sharadox/invoice-web-library/invoice-table";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { InvoiceLedgerProperties } from "@sharadox/platform-web-library/invoice-ledger/type";

const NEVER = new Promise<never>(() => {});

/** Where a document opens: its PDF once stored (`/file/<id>.pdf`), else its section. */
const invoiceHref = (invoice: InvoiceSummary) => (invoice.fileId ? `/file/${invoice.fileId}.pdf` : "#invoice");

/** Reads the next pages through `invoice-list` with the list's filter; a refusal fails the read. */
const pageReader =
  ({ perform, filter }: Pick<InvoiceLedgerProperties, "perform" | "filter">) =>
  async (cursor: string) => {
    const answer = await perform("invoice-list", { ...filter, cursor });
    if (isRefusal(answer)) throw new Error(answer.reason);
    return answer.result as Page<InvoiceSummary>;
  };

/** The table once the clients' names (and, with `empty`, the first page) are there. */
function LoadedLedger({ locale, perform, invoices, filter, names, caption, empty }: InvoiceLedgerProperties) {
  const named = use(names);
  if (empty && use(invoices).items.length === 0)
    return <EmptyState icon="document-check" title={empty.title} description={empty.text} headingLevel={3} compact />;
  return (
    <InvoiceTable
      locale={locale}
      invoices={invoices}
      readInvoicePage={pageReader({ perform, filter })}
      invoiceHref={invoiceHref}
      customerName={(invoice) => named[invoice.customerPartyId] ?? ""}
      {...(caption === undefined ? {} : { caption })}
    />
  );
}

/**
 * Invoices, receipts and credit notes in invoice-web-library's `InvoiceTable` (cards on a phone), read through the
 * registry: the first page given, the next ones through `invoice-list` with the same filter as the list's end nears;
 * each client named, each number opening the document's PDF. Finance's Invoices and To Invoice (drafts waiting for the
 * invoicing program, with `empty` words of their own) sections. While the first page is on its way, the table's
 * skeleton rows.
 *
 * @example
 * <InvoiceLedger locale="pt" perform={screen.perform} invoices={first} filter={{}} names={names} />
 */
export function InvoiceLedger(properties: InvoiceLedgerProperties) {
  return (
    <Suspense
      fallback={
        <InvoiceTable
          locale={properties.locale}
          invoices={NEVER}
          readInvoicePage={pageReader(properties)}
          invoiceHref={invoiceHref}
        />
      }
    >
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
