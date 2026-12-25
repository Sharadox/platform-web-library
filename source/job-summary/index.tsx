"use client";
import { use } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { DateField } from "@sharadox/interface-web-library/date-field";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { ProgressBar } from "@sharadox/interface-web-library/progress-bar";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { localeTag, say as sayWork, STATE_TONES, WORK_WORDS, writeDay } from "@sharadox/work-web-library/work-words";
import { useJobSave } from "@sharadox/platform-web-library/job-action";
import { JobAddressPanel } from "@sharadox/platform-web-library/job-address-panel";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ReactNode } from "react";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type {
  JobSummaryFallbackProperties,
  JobSummaryProperties,
} from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A day, or Not Set. */
const writeOptionalDay = (day: string | null, locale: PlatformLocale) =>
  day ? writeDay(day, locale) : say(JOB_WORDS.summary.notSet, locale);

/** Labelled values, each its own row. */
function Values({ rows }: { rows: readonly [string, ReactNode][] }) {
  return (
    <dl className={styles.values}>
      {rows.map(([label, value]) => (
        <div key={label} className={styles.value}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The summary's rows, with skeletons until the job and its client are there; without the client (null), no client. */
function summaryRows(locale: PlatformLocale, job?: Job, client?: Awaited<JobSummaryProperties["client"]>) {
  const wait = <SkeletonValue width="12ch" />;
  const state: [string, ReactNode] = [
    say(JOB_WORDS.summary.state, locale),
    job ? (
      <StatusBadge tone={STATE_TONES.job[job.state]}>{sayWork(WORK_WORDS.jobState[job.state], locale)}</StatusBadge>
    ) : (
      wait
    ),
  ];
  if (client === null) return [state];
  return [[say(JOB_WORDS.summary.client, locale), client ? client.name : wait], state] as [string, ReactNode][];
}

/** The planning panel's rows. */
const planRows = (locale: PlatformLocale, job?: Job): [string, ReactNode][] => {
  const wait = <SkeletonValue width="10ch" />;
  return [
    [say(JOB_WORDS.summary.start, locale), job ? writeOptionalDay(job.startOn, locale) : wait],
    [say(JOB_WORDS.summary.deadline, locale), job ? writeOptionalDay(job.deadlineOn, locale) : wait],
    [say(JOB_WORDS.summary.estimate, locale), job ? writeOptionalDay(job.finishEstimateOn, locale) : wait],
    [say(JOB_WORDS.summary.priority, locale), job ? (job.priority ?? say(JOB_WORDS.summary.notSet, locale)) : wait],
  ];
};

/** The date field's words. */
const dateWords = (locale: PlatformLocale) => ({
  chooseDate: say(JOB_WORDS.common.chooseDate, locale),
  previousMonth: say(JOB_WORDS.common.previousMonth, locale),
  nextMonth: say(JOB_WORDS.common.nextMonth, locale),
});

/** The edit panel's words. */
const panelWords = (locale: PlatformLocale) => ({
  edit: say(JOB_WORDS.common.edit, locale),
  save: say(JOB_WORDS.common.save, locale),
  cancel: say(JOB_WORDS.common.cancel, locale),
  saving: say(JOB_WORDS.common.saving, locale),
  saved: say(JOB_WORDS.common.saved, locale),
});

/**
 * The summary's real cards without the data, accepting nothing.
 *
 * @example
 * <PlatformSection … fallback={<JobSummaryFallback locale="en" />}>…</PlatformSection>
 */
export function JobSummaryFallback({ locale, heading = true }: JobSummaryFallbackProperties) {
  return (
    <div className={styles.summary}>
      {heading && (
        <Card>
          <div className={styles.head}>
            <SkeletonValue label={say(JOB_WORDS.section.summary, locale)} width="24ch" />
            <Values rows={summaryRows(locale)} />
          </div>
        </Card>
      )}
      <Card
        title={say(JOB_WORDS.summary.dates, locale)}
        description={say(JOB_WORDS.summary.datesText, locale)}
        action={
          <Button look="secondary" icon="pencil" disabled>
            {say(JOB_WORDS.common.edit, locale)}
          </Button>
        }
      >
        <Values rows={planRows(locale)} />
      </Card>
      <Card
        title={say(JOB_WORDS.summary.address, locale)}
        description={say(JOB_WORDS.summary.addressText, locale)}
        action={
          <Button look="secondary" icon="pencil" disabled>
            {say(JOB_WORDS.address.change, locale)}
          </Button>
        }
      >
        <SkeletonValue width="24ch" />
      </Card>
    </div>
  );
}

/**
 * A job's summary: its number and title as the page's heading, its client, state and how many of its tasks are
 * done (under a detail's header, `heading={false}`: never its name, client or state again, and no first card at all
 * unless it has progress or a canceled reason); then its dates and priority (start, deadline, estimated finish, priority) read-only with Edit, for
 * an account that may plan (`job-start-set`, `job-deadline-set`, `job-priority-set`; the estimate with `job:write`,
 * `job-estimate-set`), each changed value sent and the page read again; then its address with Change Address
 * (`JobAddressPanel`, with `job:write`). Without the client (an account that can't read it), neither its name nor the
 * address panel shows.
 *
 * @example
 * <JobSummary locale="en" perform={perform} job={job} client={client} mayPlan={screen.may("priority", "write")} mayWrite={screen.may("job", "write")} />
 */
export function JobSummary({
  locale,
  perform,
  job: jobPromise,
  client: clientPromise,
  mayPlan,
  mayWrite,
  heading = true,
}: JobSummaryProperties) {
  const job = use(jobPromise);
  const client = use(clientPromise);
  const plan = use(mayPlan);
  const write = use(mayWrite);
  const save = useJobSave(locale);
  const counted = job.counts.tasks;
  const done = counted - job.counts.openTasks;
  const onSave = (form: FormData) => {
    const changes: (() => Promise<PlatformScreenAnswer>)[] = [];
    const day = (name: string) => (form.get(name) as string) || null;
    const priorityText = form.get("priority") as string;
    const priority = priorityText === "" ? null : Number(priorityText);
    if (day("start") !== job.startOn)
      changes.push(() => perform("job-start-set", { jobId: job.id, startOn: day("start") }));
    if (day("deadline") !== job.deadlineOn)
      changes.push(() => perform("job-deadline-set", { jobId: job.id, deadlineOn: day("deadline") }));
    if (write && day("estimate") !== job.finishEstimateOn)
      changes.push(() => perform("job-estimate-set", { jobId: job.id, finishOn: day("estimate") }));
    if (priority !== job.priority) changes.push(() => perform("job-priority-set", { jobId: job.id, priority }));
    return save(changes);
  };
  const tag = localeTag(locale);
  return (
    <div className={styles.summary}>
      {(heading || job.canceledReason || counted > 0) && (
        <Card>
          <div className={styles.head}>
            {heading && (
              <h1 className={styles.title}>
                {job.number} · {job.title}
              </h1>
            )}
            <Values
              rows={[
                // Under a detail's header, which already shows the name, the client and the state: none again.
                ...(heading ? summaryRows(locale, job, client) : []),
                ...(job.canceledReason
                  ? [[say(JOB_WORDS.summary.canceledReason, locale), job.canceledReason] as [string, ReactNode]]
                  : []),
              ]}
            />
            {counted > 0 && (
              <ProgressBar
                label={sayWork(WORK_WORDS.job.progress, locale)}
                value={done}
                max={counted}
                valueText={`${done} ${sayWork(WORK_WORDS.job.of, locale)} ${counted}`}
              />
            )}
          </div>
        </Card>
      )}
      <Card>
        <EditablePanel
          titled
          note={say(JOB_WORDS.summary.datesText, locale)}
          words={panelWords(locale)}
          label={say(JOB_WORDS.summary.dates, locale)}
          view={<Values rows={planRows(locale, job)} />}
          editButton={({ onClick, ...button }) => (
            <Button {...button} disabled={!plan} onClick={onClick}>
              {say(JOB_WORDS.common.edit, locale)}
            </Button>
          )}
          fields={
            <div className={styles.fields}>
              <DateField
                label={say(JOB_WORDS.summary.start, locale)}
                words={dateWords(locale)}
                locale={tag}
                name="start"
                defaultValue={job.startOn ?? ""}
              />
              <DateField
                label={say(JOB_WORDS.summary.deadline, locale)}
                words={dateWords(locale)}
                locale={tag}
                name="deadline"
                defaultValue={job.deadlineOn ?? ""}
              />
              <DateField
                label={say(JOB_WORDS.summary.estimate, locale)}
                words={dateWords(locale)}
                locale={tag}
                name="estimate"
                defaultValue={job.finishEstimateOn ?? ""}
                disabled={!write}
              />
              <NumberField
                label={say(JOB_WORDS.summary.priority, locale)}
                words={{
                  decrease: say(JOB_WORDS.common.decrease, locale),
                  increase: say(JOB_WORDS.common.increase, locale),
                }}
                name="priority"
                defaultValue={job.priority}
                min={-1000}
                max={1000}
                hint={say(JOB_WORDS.summary.priorityHint, locale)}
              />
            </div>
          }
          onSave={onSave}
        />
      </Card>
      {client && (
        <Card>
          <JobAddressPanel locale={locale} perform={perform} job={job} client={client} mayWrite={write} />
        </Card>
      )}
    </div>
  );
}
