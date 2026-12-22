"use client";
import { Suspense, use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { Select } from "@sharadox/interface-web-library/select";
import { useToast } from "@sharadox/interface-web-library/toast";
import { INVOICE_WORDS } from "@sharadox/invoice-web-library/invoice-words";
import { writeDecimal } from "@sharadox/money-web-library/decimal-write";
import { methodWords, PAYMENT_LOCALE_TAGS } from "@sharadox/payment-web-library/payment-words";
import { writeCsv } from "@sharadox/platform-web-library/csv-write";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ScreenRefusal } from "@sharadox/interface-web-library/screen-action/type";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { Payment } from "@sharadox/payment-web-library/payment/type";
import type { FinanceExportAllowed, FinanceExportProperties } from "@sharadox/platform-web-library/finance-export/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

const MONTHS = 24;

/** The refusals the Exports card words itself: a provider without SAF-T (records-only) makes it in its own program. */
const EXPORT_REFUSALS: Readonly<Record<string, Record<PlatformLocale, string>>> = {
  "provider-unsupported": FINANCE_WORDS.export.saftElsewhere,
};

/** A refusal met on the way, so the export stops and says why. */
class Refused extends Error {
  readonly refusal: ScreenRefusal;
  constructor(refusal: ScreenRefusal) {
    super(refusal.reason);
    this.refusal = refusal;
  }
}

/** A month as `yyyy-mm`, `months` before the month of `today`. */
function monthBefore(today: string, months: number) {
  const [year, month] = today.split("-").map(Number) as [number, number];
  const index = year * 12 + month - 1 - months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** A month's name in the locale, Title Case ("December 2026", "Dezembro de 2026"). */
function monthWords(month: string, locale: PlatformLocale) {
  const words = new Intl.DateTimeFormat(PAYMENT_LOCALE_TAGS[locale], {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The day after a month's last (`yyyy-mm-dd`), and its last. */
function spanOf(month: string) {
  const [year, number] = month.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** Saves a text as a file in the browser. */
function download(fileName: string, text: string) {
  const address = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(address);
}

/** The card with its month and buttons; `may` undefined while the ways are on their way (everything disabled). */
function ExportView({
  locale,
  perform,
  today,
  may,
  save = download,
  navigate = (url) => window.location.assign(url),
}: Omit<FinanceExportProperties, "allowed"> & { may: FinanceExportAllowed | undefined }) {
  const { notify } = useToast();
  const [month, setMonth] = useState(() => monthBefore(today, 0));
  const [busy, setBusy] = useState<"saft" | "documents" | "payments" | null>(null);
  const text = (words: Record<PlatformLocale, string>) => say(words, locale);

  /** An operation's result, or a stop with its refusal. */
  const ask = async <Result,>(name: string, input: object) => {
    const answer = await perform(name, input);
    if (isRefusal(answer)) throw new Refused(answer);
    return answer.result as Result;
  };
  /** Every page of a list, until one says to stop. */
  const readAll = async <Item,>(name: string, input: object, enough: (page: Item[]) => boolean = () => false) => {
    const items: Item[] = [];
    let cursor: string | null = null;
    do {
      const page: Page<Item> = await ask<Page<Item>>(name, cursor === null ? input : { ...input, cursor });
      items.push(...page.items);
      cursor = enough(page.items) ? null : page.nextCursor;
    } while (cursor !== null);
    return items;
  };
  const readNames = async (partyIds: string[]) => {
    const entries = await Promise.all(
      [...new Set(partyIds)].map(async (partyId) => {
        const answer = await perform("party-read", { partyId });
        return [partyId, isRefusal(answer) ? "" : (answer.result as { name: string }).name] as const;
      }),
    );
    return new Map(entries);
  };
  const run = async (which: NonNullable<typeof busy>, work: () => Promise<string | null>) => {
    setBusy(which);
    try {
      const done = await work();
      if (done) notify(done, "success");
    } catch (error) {
      notify(
        error instanceof Refused
          ? (EXPORT_REFUSALS[error.refusal.reason]?.[locale] ?? explainPlatformRefusal(error.refusal, locale))
          : text(PLATFORM_WORDS.common.failed),
        "error",
      );
    } finally {
      setBusy(null);
    }
  };

  const exportSaft = () =>
    run("saft", async () => {
      const [year, number] = month.split("-").map(Number) as [number, number];
      const answer = await ask<{ status: "pending" | "empty" } | { status: "ready"; url: string }>(
        "invoice-saft-export",
        { year, month: number },
      );
      if (answer.status === "ready") {
        navigate(answer.url);
        return text(FINANCE_WORDS.export.saftReady);
      }
      notify(
        text(answer.status === "pending" ? FINANCE_WORDS.export.saftPending : FINANCE_WORDS.export.saftEmpty),
        "info",
      );
      return null;
    });
  const exportDocuments = () =>
    run("documents", async () => {
      const invoices = await readAll<InvoiceSummary>("invoice-list", { ...spanOf(month), limit: 100 });
      const names = await readNames(invoices.map((invoice) => invoice.customerPartyId));
      const words = FINANCE_WORDS.csv;
      save(
        `documents-${month}.csv`,
        writeCsv([
          [
            words.number,
            words.atcud,
            words.kind,
            words.state,
            words.day,
            words.customer,
            words.total,
            words.tax,
            words.currency,
          ].map(text),
          ...invoices.map((invoice) => [
            invoice.number ?? "",
            invoice.atcud ?? "",
            text(INVOICE_WORDS.kind[invoice.kind]),
            text(INVOICE_WORDS.state[invoice.state]),
            invoice.issuedOn,
            names.get(invoice.customerPartyId)!,
            writeDecimal(invoice.total),
            writeDecimal(invoice.tax),
            invoice.total.currency,
          ]),
        ]),
      );
      return text(FINANCE_WORDS.export.downloaded);
    });
  const exportPayments = () =>
    run("payments", async () => {
      const { from, to } = spanOf(month);
      const inMonth = (payment: Payment) => dayOf(payment.receivedAt) >= from && dayOf(payment.receivedAt) <= to;
      // The latest first: a page reaching before the month is the last one needed.
      const payments = (
        await readAll<Payment>("payment-list", { limit: 100 }, (page) =>
          page.some((payment) => dayOf(payment.receivedAt) < from),
        )
      ).filter(inMonth);
      const names = await readNames(payments.map((payment) => payment.payerPartyId));
      const words = FINANCE_WORDS.csv;
      save(
        `payments-${month}.csv`,
        writeCsv([
          [words.day, words.payer, words.method, words.amount, words.refunded, words.reference, words.currency].map(
            text,
          ),
          ...payments.map((payment) => [
            dayOf(payment.receivedAt),
            names.get(payment.payerPartyId)!,
            methodWords(payment.method, locale),
            writeDecimal(payment.amount),
            writeDecimal(payment.refunded),
            payment.source.type === "manual" ? payment.source.reference : payment.source.paymentIntentId,
            payment.amount.currency,
          ]),
        ]),
      );
      return text(FINANCE_WORDS.export.downloaded);
    });

  const button = (
    which: NonNullable<typeof busy>,
    label: string,
    onClick: () => void,
    look: "primary" | "secondary",
  ) => (
    <Button
      look={look}
      icon="download"
      disabled={may === undefined || busy !== null}
      pending={busy === which}
      pendingLabel={text(FINANCE_WORDS.export.preparing)}
      onClick={onClick}
    >
      {label}
    </Button>
  );
  const options = Array.from({ length: MONTHS }, (_, index) => {
    const value = monthBefore(today, index);
    return { value, label: monthWords(value, locale) };
  });
  return (
    <Card title={text(FINANCE_WORDS.export.title)} description={text(FINANCE_WORDS.description.export)}>
      <div className={styles.export}>
        <Select
          label={text(FINANCE_WORDS.export.month)}
          options={options}
          value={month}
          onChange={setMonth}
          disabled={may === undefined}
        />
        <div className={styles.actions}>
          {(may?.saft ?? true) && button("saft", text(FINANCE_WORDS.export.saft), exportSaft, "primary")}
          {(may?.documents ?? true) &&
            button("documents", text(FINANCE_WORDS.export.invoiceCsv), exportDocuments, "secondary")}
          {(may?.payments ?? true) &&
            button("payments", text(FINANCE_WORDS.export.paymentCsv), exportPayments, "secondary")}
        </div>
      </div>
    </Card>
  );
}

/** The card once the ways are there. */
function LoadedExport({ allowed, ...properties }: FinanceExportProperties) {
  return <ExportView {...properties} may={use(allowed)} />;
}

/**
 * Finance's Exports section, for the accountant: a month (the last 24, today's on the company's clock chosen),
 * then Download SAF-T (the invoicing provider's file through `invoice-saft-export`: opened once ready, or "being
 * prepared" and "no documents" said; a provider without it, a records-only company's, says the SAF-T comes from its
 * invoicing program; any other refusal says its words), Download Documents (CSV: the month's invoices, receipts and credit
 * notes through every page of `invoice-list`, each client named) and Download Payments (CSV: the month's payments
 * through `payment-list`), each as the account may. A spinner on the button pressed; every result a notification.
 *
 * @example
 * <FinanceExport locale="pt" perform={screen.perform} today="2027-01-04" allowed={allowed} />
 */
export function FinanceExport(properties: FinanceExportProperties) {
  return (
    <Suspense fallback={<ExportView {...properties} may={undefined} />}>
      <LoadedExport {...properties} />
    </Suspense>
  );
}
