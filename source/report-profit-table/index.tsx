"use client";
import { Suspense, use } from "react";
import { DataTable } from "@sharadox/interface-web-library/data-table";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { addMoney } from "@sharadox/money-web-library/money-add";
import { createMoney } from "@sharadox/money-web-library/money";
import { localeTag, writeMoney } from "@sharadox/work-web-library/work-words";
import { writeMinutes } from "@sharadox/platform-web-library/job-time-section";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { useTableSort } from "@sharadox/platform-web-library/table-sort";
import type { DataTableColumn } from "@sharadox/interface-web-library/data-table/type";
import { REPORT_WORDS } from "@sharadox/platform-web-library/report-words";
import styles from "./index.module.scss";
import type { Money } from "@sharadox/money-web-library/money/type";
import type {
  ReportProfit,
  ReportProfitTableProperties,
} from "@sharadox/platform-web-library/report-profit-table/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The table; `rows` undefined while on their way. */
function ProfitView({
  locale,
  currency,
  rows,
}: Omit<ReportProfitTableProperties, "profits"> & { rows: readonly ReportProfit[] | undefined }) {
  const text = (words: Record<PlatformLocale, string>) => say(words, locale);
  const money = (amount: Money | null) => (amount === null ? null : writeMoney(amount, locale));
  const percent = new Intl.NumberFormat(localeTag(locale), { style: "percent", maximumFractionDigits: 1 });
  const compare = (read: (row: ReportProfit) => number | null) => (first: ReportProfit, second: ReportProfit) =>
    (read(first) ?? 0) - (read(second) ?? 0);
  const amount = (key: string, label: string, read: (row: ReportProfit) => Money | null) => ({
    key,
    label,
    align: "end" as const,
    sortable: true,
    compare: compare((row) => read(row)?.amount ?? null),
    cell: (row: ReportProfit) => money(read(row)),
  });
  // Hidden prices (no `price:read`): every amount null, the margin too, and no total.
  const hidden = rows?.some((row) => row.profit === null) ?? false;
  const total =
    rows === undefined || hidden || rows.length === 0
      ? undefined
      : rows.reduce((sum, row) => addMoney(sum, row.profit!), createMoney(0, currency));
  const columns: DataTableColumn<ReportProfit>[] = [
    {
      key: "job",
      label: text(REPORT_WORDS.profit.job),
      cell: (row) => (
        <span className={styles.job}>
          {`${row.number} · ${row.title}`}
          {(row.labor.uncostedMinutes > 0 || row.materials.uncostedLines > 0) && (
            <StatusBadge tone="warning" title={text(REPORT_WORDS.table.missingCostText)}>
              {text(REPORT_WORDS.table.missingCost)}
            </StatusBadge>
          )}
        </span>
      ),
    },
    amount("net", text(REPORT_WORDS.table.price), (row) => row.net),
    amount("materials", text(REPORT_WORDS.profit.materials), (row) => row.materials.cost),
    {
      ...amount("labor", text(REPORT_WORDS.profit.labor), (row) => row.labor.cost),
      cell: (row) => (
        <span className={styles.labor}>
          {money(row.labor.cost)}
          <span className={styles.minutes}>{writeMinutes(row.labor.minutes, locale)}</span>
        </span>
      ),
    },
    amount("profit", text(REPORT_WORDS.profit.profit), (row) => row.profit),
    {
      key: "margin",
      label: text(REPORT_WORDS.profit.margin),
      align: "end",
      sortable: true,
      compare: compare((row) => row.marginBasisPoints),
      cell: (row) =>
        row.profit === null || row.marginBasisPoints === null ? null : percent.format(row.marginBasisPoints / 10_000),
    },
  ];
  const order = useTableSort(rows, columns, { key: "profit", direction: "descending" });
  return (
    <div className={styles.table}>
      <DataTable
        caption={text(REPORT_WORDS.section.profit)}
        identify={(row) => row.jobId}
        primary="job"
        rowHref={(row) => `/${locale}/job/${row.jobId}`}
        words={{
          actions: text(JOB_WORDS.list.actions),
          loading: text(JOB_WORDS.list.loading),
          sortBy: text(JOB_WORDS.list.sortBy),
          ascending: text(JOB_WORDS.list.ascending),
          descending: text(JOB_WORDS.list.descending),
        }}
        columns={columns}
        rows={order.rows}
        sort={order.sort}
        onSortChange={order.onSortChange}
        empty={
          <EmptyState
            compact
            icon="euro"
            title={text(REPORT_WORDS.table.none)}
            description={text(REPORT_WORDS.table.noneText)}
          />
        }
      />
      {hidden && <p className={styles.note}>{text(REPORT_WORDS.table.hidden)}</p>}
      {total && (
        <p className={styles.total}>
          {text(REPORT_WORDS.table.total)} <strong>{money(total)}</strong>
        </p>
      )}
    </div>
  );
}

/** The table once the profits are there. */
function LoadedProfit({ profits, ...properties }: Required<ReportProfitTableProperties>) {
  return <ProfitView {...properties} rows={use(profits)} />;
}

/**
 * Reports' Profit per Job: each job (its number and title, leading to its page; Missing Costs when some minutes or
 * materials have no cost yet) with its price without VAT, materials, labor (and its time), profit and margin,
 * sortable, then the total profit. Amounts the account may not see (null, without `price:read`) show as nothing,
 * never as zero, the margin and the total too, and a line says why. Skeleton rows while the profits are on their
 * way.
 *
 * @example
 * <ReportProfitTable locale="en" currency="EUR" profits={profits} />
 */
export function ReportProfitTable({ profits, ...properties }: ReportProfitTableProperties) {
  const loading = <ProfitView {...properties} rows={undefined} />;
  if (!profits) return loading;
  return (
    <Suspense fallback={loading}>
      <LoadedProfit {...properties} profits={profits} />
    </Suspense>
  );
}
