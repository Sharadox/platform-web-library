"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { ProgressBar } from "@sharadox/interface-web-library/progress-bar";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { STATE_TONES, WORK_WORDS, writeDay } from "@sharadox/work-web-library/work-words";
import { fillText } from "@sharadox/platform-web-library/feed-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { WorkJobStatusProperties } from "@sharadox/platform-web-library/work-job-status/type";

const words = WORK_AREA_WORDS.status;

/** The card once the job is in. */
function LoadedStatus({ locale, job }: WorkJobStatusProperties) {
  const found = use(job);
  const { tasks, openTasks } = found.counts;
  const done = tasks - openTasks;
  return (
    <Card>
      <div className={styles.status}>
        <h3 className={styles.title}>
          {fillText(WORK_AREA_WORDS.entry.job, locale, { number: found.number, title: found.title })}
        </h3>
        <dl className={styles.facts}>
          <div>
            <dt>{say(words.state, locale)}</dt>
            <dd>
              <StatusBadge tone={STATE_TONES.job[found.state]}>
                {say(WORK_WORDS.jobState[found.state], locale)}
              </StatusBadge>
            </dd>
          </div>
          {found.startOn && (
            <div>
              <dt>{say(words.start, locale)}</dt>
              <dd>{writeDay(found.startOn, locale)}</dd>
            </div>
          )}
          <div>
            <dt>{say(words.estimate, locale)}</dt>
            <dd>
              {found.finishEstimateOn ? writeDay(found.finishEstimateOn, locale) : say(words.estimateUnknown, locale)}
            </dd>
          </div>
        </dl>
        {tasks > 0 ? (
          <ProgressBar
            label={say(words.progress, locale)}
            value={done}
            max={tasks}
            valueText={fillText(words.progressValue, locale, { done: String(done), all: String(tasks) })}
            tone={done === tasks ? "success" : "accent"}
          />
        ) : (
          <p className={styles.note}>{say(words.noTasks, locale)}</p>
        )}
      </div>
    </Card>
  );
}

/**
 * A client's job at a glance: its number and title, its state in words, its start, its estimated finish (the date staff
 * set, else "We'll Tell You Soon") and a progress bar of the tasks done (finished or canceled) over all of them. While
 * on its way, the card's skeleton.
 *
 * @example
 * <WorkJobStatus locale="pt" job={screen.read("job-read", { jobId })} />
 */
export function WorkJobStatus(properties: WorkJobStatusProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedStatus {...properties} />
    </Suspense>
  );
}
