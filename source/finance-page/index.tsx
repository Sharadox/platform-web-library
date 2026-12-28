import { INVOICE_WORDS } from "@sharadox/invoice-web-library/invoice-words";
import { DraftInvoiceRecord } from "@sharadox/platform-web-library/draft-invoice-record";
import { FinanceExport } from "@sharadox/platform-web-library/finance-export";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { InvoiceLedger } from "@sharadox/platform-web-library/invoice-ledger";
import { OwedRequestList } from "@sharadox/platform-web-library/owed-request-list";
import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";
import { PaymentLedger } from "@sharadox/platform-web-library/payment-ledger";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { RefundList } from "@sharadox/platform-web-library/refund-list";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { Payment, PaymentRequestState } from "@sharadox/payment-web-library/payment/type";
import type { FinancePageProperties } from "@sharadox/platform-web-library/finance-page/type";
import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** The Finance page's sections, in order, for its side menu. */
export const FINANCE_SECTIONS: readonly PlatformPageSection[] = [
  { key: "owed", label: FINANCE_WORDS.section.owed, text: FINANCE_WORDS.description.owed },
  { key: "received", label: FINANCE_WORDS.section.received, text: FINANCE_WORDS.description.received },
  { key: "to-invoice", label: FINANCE_WORDS.section.toInvoice, text: FINANCE_WORDS.description.toInvoice },
  { key: "invoice", label: FINANCE_WORDS.section.invoice, text: FINANCE_WORDS.description.invoice },
  { key: "refund", label: FINANCE_WORDS.section.refund, text: FINANCE_WORDS.description.refund },
  { key: "export", label: FINANCE_WORDS.section.export, text: FINANCE_WORDS.description.export },
];

/** The states of what is owed, the most urgent first. */
const OWED: readonly PaymentRequestState[] = ["overdue", "partly-paid", "sent"];
const LIMIT = 100;

/**
 * The Finance area's page (`/<locale>/finance`), for the site's route: Owed (`payment-request-list` overdue, partly
 * paid and sent, each a staff `PaymentRequestCard`), Received (`payment-list` in payment-web-library's
 * `PaymentSection`, with Record Payment and Refund; a request no longer open that a payment paid read with
 * `payment-request-read`, for its number), To Invoice (draft documents waiting for the invoicing program; those of a company whose documents are made
 * elsewhere each with Record, `DraftInvoiceRecord`),
 * Invoices (`invoice-list` in invoice-web-library's table, paged), Refunds and Disputes, and Exports (SAF-T, documents
 * and payments as CSV). Every read goes through the registry and streams into its own section; what is shown and
 * enabled follows `screen.may` (the server still refuses). Payers' and clients' names come from `party-read`.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/finance/page.tsx
 * export default async function Page({ params }) {
 *   const screen = await readScreen(params);
 *   return <FinancePage screen={screen} currency="EUR" today={readPlatformToday(configuration)} timeZone="Europe/Lisbon" />;
 * }
 */
export function FinancePage({ screen, currency, today, timeZone = "UTC" }: FinancePageProperties) {
  const { locale } = screen;
  const words = {
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  };
  const owed = handleRejection(
    Promise.all(
      OWED.map((state) =>
        screen
          .read<Page<ShownPaymentRequest>>("payment-request-list", { state, limit: LIMIT })
          .then((page) => page.items),
      ),
    ).then((lists) => lists.flat()),
  );
  const payments = handleRejection(
    screen.read<Page<Payment>>("payment-list", { limit: LIMIT }).then((page) => page.items),
  );
  // The requests the payments are placed on that are no longer open (paid, canceled), each read once: so a payment
  // says "number · payer" for every request it paid.
  const placed = handleRejection(
    Promise.all([owed.catch((): ShownPaymentRequest[] => []), payments]).then(([open, received]) => {
      const known = new Set(open.map((request) => request.id));
      const ids = [
        ...new Set(received.flatMap((payment) => payment.allocations.map((allocation) => allocation.paymentRequestId))),
      ].filter((id) => !known.has(id));
      return Promise.all(
        ids.map((paymentRequestId) =>
          screen.read<ShownPaymentRequest>("payment-request-read", { paymentRequestId }).then(
            (request): ShownPaymentRequest[] => [request],
            (): ShownPaymentRequest[] => [],
          ),
        ),
      ).then((found) => found.flat());
    }),
  );
  const drafts = handleRejection(
    screen.read<Page<InvoiceSummary>>("invoice-list", { states: ["draft"], limit: LIMIT }),
  );
  const invoices = handleRejection(screen.read<Page<InvoiceSummary>>("invoice-list", { limit: 25 }));
  const payerNames = handleRejection(
    owed.then((requests) =>
      readPartyNames(
        screen,
        requests.map((request) => request.payerPartyId),
      ),
    ),
  );
  const paymentNames = handleRejection(
    Promise.all([owed.catch(() => []), payments]).then(([requests, received]) =>
      readPartyNames(screen, [
        ...requests.map((request) => request.payerPartyId),
        ...received.map((payment) => payment.payerPartyId),
      ]),
    ),
  );
  const customerNames = (page: Promise<Page<InvoiceSummary>>) =>
    handleRejection(
      page.then((first) =>
        readPartyNames(
          screen,
          first.items.map((invoice) => invoice.customerPartyId),
        ),
      ),
    );
  const draftNames = customerNames(drafts);
  const requestWays = Promise.all([
    screen.may("payment-request", "write"),
    screen.may("payment-request", "delete"),
  ]).then(([send, cancel]) => ({ send, cancel }));
  const paymentWays = Promise.all([screen.may("payment", "create"), screen.may("payment", "delete")]).then(
    ([record, refund]) => ({ record, refund }),
  );
  const exportWays = Promise.all([screen.may("invoice", "read"), screen.may("payment", "read")]).then(
    ([invoice, payment]) => ({ saft: invoice, documents: invoice, payments: payment }),
  );
  const title = (key: string) => say(FINANCE_SECTIONS.find((section) => section.key === key)!.label, locale);
  const text = (key: string) => say(FINANCE_SECTIONS.find((section) => section.key === key)!.text, locale);

  return (
    <>
      <PageFollower />
      <PlatformSection
        id="owed"
        title={title("owed")}
        description={say(FINANCE_WORDS.description.owed, locale)}
        {...words}
      >
        <OwedRequestList
          locale={locale}
          {...(screen.numberingStyle ? { numberingStyle: screen.numberingStyle } : {})}
          perform={screen.perform}
          requests={owed}
          names={payerNames}
          allowed={requestWays}
        />
      </PlatformSection>
      <PlatformSection
        id="received"
        title={title("received")}
        description={say(FINANCE_WORDS.description.received, locale)}
        {...words}
      >
        <PaymentLedger
          locale={locale}
          currency={currency}
          timeZone={timeZone}
          perform={screen.perform}
          payments={payments}
          requests={owed}
          placed={placed}
          names={paymentNames}
          allowed={paymentWays}
        />
      </PlatformSection>
      <PlatformSection
        id="to-invoice"
        title={title("to-invoice")}
        description={say(FINANCE_WORDS.description.toInvoice, locale)}
        {...words}
      >
        <InvoiceLedger
          locale={locale}
          perform={screen.perform}
          invoices={drafts}
          filter={{ states: ["draft"], limit: LIMIT }}
          names={draftNames}
          caption={title("to-invoice")}
          empty={{
            title: say(FINANCE_WORDS.toInvoice.none, locale),
            text: say(FINANCE_WORDS.toInvoice.noneText, locale),
          }}
        />
        <DraftInvoiceRecord
          locale={locale}
          perform={screen.perform}
          currency={currency}
          today={today}
          invoices={drafts}
          names={draftNames}
          allowed={screen.may("invoice", "create")}
        />
      </PlatformSection>
      <PlatformSection id="invoice" title={title("invoice")} description={text("invoice")} {...words}>
        <InvoiceLedger
          locale={locale}
          perform={screen.perform}
          invoices={invoices}
          filter={{ limit: 25 }}
          names={customerNames(invoices)}
          caption={say(INVOICE_WORDS.invoice.invoices, locale)}
        />
      </PlatformSection>
      <PlatformSection id="refund" title={title("refund")} description={text("refund")} {...words}>
        <RefundList locale={locale} payments={payments} names={paymentNames} />
      </PlatformSection>
      <PlatformSection id="export" title={title("export")} description={text("export")} hideTitle={false} {...words}>
        <FinanceExport locale={locale} perform={screen.perform} today={today} allowed={exportWays} />
      </PlatformSection>
    </>
  );
}
