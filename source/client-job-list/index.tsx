"use client";
import { Suspense, use } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { usePagedList } from "@sharadox/interface-web-library/paged-list";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { STATE_TONES, WORK_WORDS, writeDay } from "@sharadox/work-web-library/work-words";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";
import { CLIENT_WORDS } from "@sharadox/platform-web-library/client-words";
import { performRead } from "@sharadox/platform-web-library/perform-read";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { ClientJobListProperties } from "@sharadox/platform-web-library/client-job-list/type";

/** One card per job, a page at a time. */
function JobCards({ locale, clientPartyId, jobs, perform }: Omit<ClientJobListProperties, "allowed">) {
  const list = usePagedList(
    use(jobs),
    (cursor) => performRead<Page<JobSummary>>(perform, "job-list", { clientPartyId, cursor }),
    ({ id }) => id,
  );
  const items = list.items!;
  if (items.length === 0)
    return (
      <EmptyState
        compact
        title={say(CLIENT_WORDS.job.none, locale)}
        description={say(CLIENT_WORDS.job.noneText, locale)}
      />
    );
  return (
    <ul className={styles.list}>
      {items.map((job) => (
        <li key={job.id} className={styles.item}>
          <Card
            title={job.number}
            description={null}
            action={
              <Button href={`/${locale}/job/${job.id}`} look="secondary">
                {say(CLIENT_WORDS.job.open, locale)}
              </Button>
            }
          >
            <p className={styles.title}>{job.title}</p>
            <div className={styles.facts}>
              <StatusBadge tone={STATE_TONES.job[job.state]}>{say(WORK_WORDS.jobState[job.state], locale)}</StatusBadge>
              {job.deadlineOn && (
                <span>
                  {say(CLIENT_WORDS.job.deadline, locale)}: {writeDay(job.deadlineOn, locale)}
                </span>
              )}
            </div>
          </Card>
        </li>
      ))}
      {list.loading && (
        <li className={styles.item}>
          <Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, locale)} />
        </li>
      )}
      {list.sentinel && <li className={styles.item}>{list.sentinel}</li>}
    </ul>
  );
}

/**
 * A client's Jobs on its page: one card per job (its number, title, state and deadline) with Open Job, leading to
 * `/<locale>/job/<id>`, newest first, a page at a time (`job-list` of the client); a note in its place when the
 * account may not read jobs.
 *
 * @example
 * <ClientJobList locale="en" clientPartyId={id} allowed={allowed} jobs={jobs} perform={perform} />
 */
export function ClientJobList({ allowed, ...properties }: ClientJobListProperties) {
  const { locale } = properties;
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, locale)} />}>
      <AllowedContent allowed={allowed} notice={say(PLATFORM_WORDS.common.unreadable, locale)}>
        <JobCards {...properties} />
      </AllowedContent>
    </Suspense>
  );
}
