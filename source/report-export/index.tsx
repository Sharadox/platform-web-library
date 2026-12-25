"use client";
import { Suspense, use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { Card } from "@sharadox/interface-web-library/card";
import { Select } from "@sharadox/interface-web-library/select";
import { useToast } from "@sharadox/interface-web-library/toast";
import { downloadFile } from "@sharadox/platform-web-library/file-download";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { monthBefore, monthOptions, monthSpan } from "@sharadox/platform-web-library/month-option";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { REPORT_WORDS } from "@sharadox/platform-web-library/report-words";
import styles from "./index.module.scss";
import type { ReportExportProperties } from "@sharadox/platform-web-library/report-export/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

const MONTHS = 24;

/** The exports, each its operation (all `report:read`, files with prices). */
type Which = "time" | "ledger" | "invoice" | "profit";
const MONTHLY: readonly Exclude<Which, "profit">[] = ["time", "ledger", "invoice"];

/** What the card knows: nothing yet (everything disabled), or whether it may export and which jobs it profits. */
type Known = { allowed: boolean; jobIds: readonly string[] } | undefined;

/** The card with its month and buttons. */
function ExportView({
  locale,
  perform,
  today,
  known,
  save = downloadFile,
}: Omit<ReportExportProperties, "allowed" | "jobIds"> & { known: Known }) {
  const { notify } = useToast();
  const [month, setMonth] = useState(() => monthBefore(today, 0));
  const [busy, setBusy] = useState<Which | null>(null);
  const text = (words: Record<PlatformLocale, string>) => say(words, locale);

  const run = async (which: Which, input: object) => {
    setBusy(which);
    try {
      const answer = await perform(`report-${which}-export`, { ...input, locale });
      if (isRefusal(answer)) notify(explainPlatformRefusal(answer, locale), "error");
      else {
        const file = answer.result as { fileName: string; text: string };
        save(file.fileName, file.text);
        notify(text(FINANCE_WORDS.export.downloaded), "success");
      }
    } catch {
      notify(text(PLATFORM_WORDS.common.failed), "error");
    } finally {
      setBusy(null);
    }
  };

  if (known && !known.allowed)
    return (
      <Card title={text(REPORT_WORDS.export.title)} description={text(REPORT_WORDS.description.export)}>
        <p className={styles.hidden}>{text(REPORT_WORDS.export.hidden)}</p>
      </Card>
    );
  const button = (which: Which, onClick: () => void, disabled = false) => (
    <Button
      key={which}
      look={which === "time" ? "primary" : "secondary"}
      icon="download"
      disabled={known === undefined || busy !== null || disabled}
      pending={busy === which}
      pendingLabel={text(FINANCE_WORDS.export.preparing)}
      onClick={onClick}
    >
      {text(REPORT_WORDS.export[which])}
    </Button>
  );
  return (
    <Card title={text(REPORT_WORDS.export.title)} description={text(REPORT_WORDS.description.export)}>
      <div className={styles.export}>
        <Select
          label={text(REPORT_WORDS.export.month)}
          options={monthOptions(today, MONTHS, locale)}
          value={month}
          onChange={setMonth}
          disabled={known === undefined}
        />
        <ButtonGroup wrap className={styles.actions}>
          {MONTHLY.map((which) => button(which, () => run(which, monthSpan(month))))}
          {button("profit", () => run("profit", { jobIds: known!.jobIds }), known?.jobIds.length === 0)}
        </ButtonGroup>
      </div>
    </Card>
  );
}

/** The card once the ways and the jobs are there. */
function LoadedExport({ allowed, jobIds, ...properties }: ReportExportProperties) {
  return <ExportView {...properties} known={{ allowed: use(allowed), jobIds: use(jobIds) }} />;
}

/**
 * Reports' Exports section: a month (the last 24, today's chosen: the month so far, as Finance's export), then Download Time per Person
 * (`report-time-export`), Download Payments (`report-ledger-export`) and Download Documents (`report-invoice-export`)
 * for that month, and Download Profit (`report-profit-export`) for the jobs the profit table shows, each a CSV file the
 * server writes in the reader's language, saved under its name. The files hold prices: an account without
 * `price:read` gets only why (the server refuses those files to it too). A spinner on the button pressed; every result
 * a notification.
 *
 * @example
 * <ReportExport locale="pt" perform={screen.perform} today="2027-01-04" jobIds={jobIds} allowed={screen.may("price", "read")} />
 */
export function ReportExport(properties: ReportExportProperties) {
  return (
    <Suspense fallback={<ExportView {...properties} known={undefined} />}>
      <LoadedExport {...properties} />
    </Suspense>
  );
}
