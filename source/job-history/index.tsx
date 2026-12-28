"use client";
import { use } from "react";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Timeline } from "@sharadox/interface-web-library/timeline";
import { localeTag } from "@sharadox/work-web-library/work-words";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import type { JobHistoryProperties } from "@sharadox/platform-web-library/job-history/type";

/** What an event is called; an event this version doesn't know is shown as it is named. */
const eventName = (event: string, locale: JobHistoryProperties["locale"]) => {
  const words = (JOB_WORDS.historyEvent as Record<string, { en: string; pt: string }>)[event];
  return words ? say(words, locale) : event;
};

/**
 * What happened to a job, newest first, as a timeline: each event named in the reader's language (Quotation Sent,
 * Task Started, Payment Received…) with who did it (or Automatically) and its moment on the company's clock; "Nothing Yet" without any.
 *
 * @example
 * <JobHistory locale="en" entries={screen.read("job-history-read", { jobId })} timeZone="Europe/Lisbon" />
 */
export function JobHistory({ locale, entries, timeZone }: JobHistoryProperties) {
  const list = use(entries);
  if (list.length === 0)
    return (
      <EmptyState
        compact
        icon="calendar"
        title={say(JOB_WORDS.history.none, locale)}
        description={say(JOB_WORDS.history.noneText, locale)}
      />
    );
  const moment = new Intl.DateTimeFormat(localeTag(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone,
  });
  return (
    <Timeline
      label={say(JOB_WORDS.history.title, locale)}
      items={list.map((entry, index) => ({
        key: `${entry.event}-${entry.subjectId}-${index}`,
        title: eventName(entry.event, locale),
        description:
          entry.byName === null
            ? say(JOB_WORDS.history.bySystem, locale)
            : `${say(JOB_WORDS.history.by, locale)} ${entry.byName}`,
        time: new Date(entry.at).toISOString(),
        timeText: moment.format(new Date(entry.at)),
      }))}
    />
  );
}
