import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { ReportExport } from "@sharadox/platform-web-library/report-export";
import { ReportProfitTable } from "@sharadox/platform-web-library/report-profit-table";
import { REPORT_WORDS } from "@sharadox/platform-web-library/report-words";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { ReportPageProperties } from "@sharadox/platform-web-library/report-page/type";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import type { ReportProfit } from "@sharadox/platform-web-library/report-profit-table/type";

/** The Reports page's sections, in order, for its side menu. */
export const REPORT_SECTIONS: readonly PlatformPageSection[] = [
  { key: "profit", label: REPORT_WORDS.section.profit, text: REPORT_WORDS.description.profit },
  { key: "export", label: REPORT_WORDS.section.export, text: REPORT_WORDS.description.export },
];

/** How many of the latest jobs the profit table shows (and Download Profit exports). */
const LIMIT = 25;

/**
 * The Reports area's page (`/<locale>/report`, `report:read`), for the site's route: Profit per Job (the latest 25
 * jobs from `job-list`, each one's `report-profit-read`: price without VAT, materials, labor, profit and margin) and
 * Exports (a month's time per person, payments and documents, and those jobs' profit, as CSV files through
 * `report-time-export`, `report-ledger-export`, `report-invoice-export` and `report-profit-export`). Every read goes
 * through the registry and streams into its own section. Reports hold prices: without `price:read` (`screen.may`) the
 * amounts show as nothing, as the registry hides them, and the exports, which the server refuses then, give way to
 * why.
 *
 * @example
 * // src/app/[locale]/(platform)/report/page.tsx
 * export default async function Page({ params }) {
 *   const screen = await readScreen(params);
 *   return <ReportPage screen={screen} currency="EUR" today={readPlatformToday(server)} />;
 * }
 */
export function ReportPage({ screen, currency, today }: ReportPageProperties) {
  const { locale } = screen;
  const words = {
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  };
  // The profits only for an account that may read reports: otherwise the part is hidden, an empty list never asked.
  const reports = screen.may("report", "read");
  const profits = handleRejection(
    readAllowed(
      reports,
      () =>
        screen
          .read<Page<{ id: string }>>("job-list", { limit: LIMIT })
          .then((page) =>
            Promise.all(page.items.map((job) => screen.read<ReportProfit>("report-profit-read", { jobId: job.id }))),
          ),
      [],
    ),
  );
  const jobIds = profits.then(
    (rows) => rows.map((row) => row.jobId),
    () => [],
  );
  const allowed = Promise.all([reports, screen.may("price", "read")]).then(([report, price]) => report && price);
  const title = (key: string) => say(REPORT_SECTIONS.find((section) => section.key === key)!.label, locale);

  return (
    <>
      <MayShow allowed={reports} loading={words.loading}>
        <PlatformSection
          id="profit"
          title={title("profit")}
          description={say(REPORT_WORDS.description.profit, locale)}
          fallback={<ReportProfitTable locale={locale} currency={currency} />}
          {...words}
        >
          <ReportProfitTable locale={locale} currency={currency} profits={profits} />
        </PlatformSection>
      </MayShow>
      <PlatformSection
        id="export"
        title={title("export")}
        description={say(REPORT_WORDS.description.export, locale)}
        hideTitle={false}
        {...words}
      >
        <ReportExport locale={locale} perform={screen.perform} today={today} jobIds={jobIds} allowed={allowed} />
      </PlatformSection>
    </>
  );
}
