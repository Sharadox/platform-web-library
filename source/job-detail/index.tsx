"use client";
import { Suspense, use, useState, type ReactNode } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { DetailPanel } from "@sharadox/interface-web-library/detail-panel";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { say as sayWork, STATE_TONES, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { JobAddressDialog } from "@sharadox/platform-web-library/job-address-dialog";
import { JobNoteDialog } from "@sharadox/platform-web-library/job-note-dialog";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ActionMenuItem } from "@sharadox/interface-web-library/action-menu/type";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobDetailProperties, JobDetailWays, JobTab } from "@sharadox/platform-web-library/job-detail/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The job's main action by its state: where its next step is done, as a jump to that tab. */
function mainAction(job: Job, ways: JobDetailWays) {
  if (["accepted", "booked", "in-progress"].includes(job.state))
    return { label: JOB_WORDS.tab.openTasks, tab: "tasks" };
  if (!ways.money) return null;
  if (job.state === "draft" || job.state === "quoted") return { label: JOB_WORDS.tab.openQuotations, tab: "money" };
  if (job.state === "delivered") return { label: JOB_WORDS.tab.requestPayment, tab: "money" };
  return null;
}

/** Goes to a tab: the panel follows the address's `#tab`. */
const goTo = (tab: JobTab) => () => {
  window.location.hash = tab;
};

/** The panel once the job, its client and the account's ways are known. */
function Known({
  locale,
  perform,
  job: jobPromise,
  client: clientPromise,
  ways: waysPromise,
  panels,
}: JobDetailProperties) {
  const [dialog, setDialog] = useState<"note" | "address" | null>(null);
  const close = () => setDialog(null);
  const job = use(jobPromise);
  const client = use(clientPromise);
  const ways = use(waysPromise);
  const tabs = (["overview", "tasks", "materials", "money", "notes", "history"] as const).filter(
    (tab) => (tab !== "money" || ways.money) && (tab !== "history" || ways.history),
  );
  const action = job && mainAction(job, ways);
  const more: ActionMenuItem[] = job
    ? [
        ...(ways.note
          ? [{ key: "note", label: say(JOB_WORDS.tab.addNote, locale), onSelect: () => setDialog("note") }]
          : []),
        ...(ways.write && client
          ? [{ key: "address", label: say(JOB_WORDS.tab.changeAddress, locale), onSelect: () => setDialog("address") }]
          : []),
        ...(ways.history
          ? [{ key: "history", label: say(JOB_WORDS.tab.openHistory, locale), onSelect: goTo("history") }]
          : []),
      ]
    : [];
  return (
    <>
      <DetailPanel
        {...base(locale)}
        {...(job ? { eyebrow: say(JOB_WORDS.tab.job, locale) } : {})}
        title={job ? `${job.number} · ${job.title}` : say(JOB_WORDS.tab.job, locale)}
        {...(job
          ? {
              status: (
                <StatusBadge tone={STATE_TONES.job[job.state]}>
                  {sayWork(WORK_WORDS.jobState[job.state], locale)}
                </StatusBadge>
              ),
            }
          : {})}
        {...(client ? { meta: client.name } : {})}
        {...(action
          ? {
              actions: (
                <Button href={`#${action.tab}`} look="primary">
                  {say(action.label, locale)}
                </Button>
              ),
            }
          : {})}
        {...(more.length > 0 ? { more: { label: say(JOB_WORDS.tab.more, locale), items: more } } : {})}
        tabs={tabs.map((tab) => ({
          value: tab,
          label: say(JOB_WORDS.tab[tab], locale),
          panel: <Panel>{panels[tab]}</Panel>,
        }))}
      />
      {job && ways.note && (
        <JobNoteDialog locale={locale} perform={perform} jobId={job.id} open={dialog === "note"} onClose={close} />
      )}
      {job && ways.write && client && (
        <JobAddressDialog
          locale={locale}
          perform={perform}
          job={job}
          client={client}
          open={dialog === "address"}
          onClose={close}
        />
      )}
    </>
  );
}

/** A tab's sections, one under another. */
function Panel({ children }: { children: ReactNode }) {
  return <div className={styles.panel}>{children}</div>;
}

/** What the panel is before anything is known. */
const base = (locale: PlatformLocale) => ({
  back: { href: `/${locale}/job`, label: say(JOB_WORDS.tab.back, locale) },
  tabsLabel: say(JOB_WORDS.tab.tabs, locale),
});

/**
 * A job's page as one panel: a header (back to Every Job, the number and title as the page's heading, the state's
 * badge, the client, the main action of the job's state as a jump to its tab: Open Quotations for a draft or a quoted
 * job, Open Tasks while it is accepted, booked or in progress, Request Payment once delivered; then More Actions: Add
 * Note and Change Address, each in a dialog of its own, and Open History, each for an account that may) and its tabs, Overview, Tasks, Materials, Money,
 * Notes and History, each drawn once and kept (Money and History only for an account that may see something in them),
 * the chosen one kept in the address (`#money`). Until the job and the account's ways are known, the header shows a
 * skeleton and only the tabs every account has.
 *
 * @example
 * <JobDetail locale="en" perform={perform} job={job} client={client} ways={ways} panels={{ overview, tasks, materials, money, notes, history }} />
 */
export function JobDetail(properties: JobDetailProperties) {
  const { locale, panels } = properties;
  return (
    <Suspense
      fallback={
        <DetailPanel
          {...base(locale)}
          eyebrow={say(JOB_WORDS.tab.job, locale)}
          title={<SkeletonValue width="24ch" />}
          tabs={(["overview", "tasks", "materials", "notes"] as const).map((tab) => ({
            value: tab,
            label: say(JOB_WORDS.tab[tab], locale),
            panel: <Panel>{panels[tab]}</Panel>,
          }))}
        />
      }
    >
      <Known {...properties} />
    </Suspense>
  );
}
