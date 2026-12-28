import { stateWords } from "@sharadox/schedule-web-library/schedule-words";
import { APPOINTMENT_TONE } from "@sharadox/schedule-web-library/appointment-tone";
import { formatTimeSpan } from "@sharadox/schedule-web-library/time-span-format";
import { say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import type { WorkEntry } from "@sharadox/platform-web-library/work-entry-list/type";
import type { JobVisit, VisitEntryOptions } from "@sharadox/platform-web-library/visit-entry-write/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * A job's visits (`job-appointment-list`) as cards for `WorkEntryList`: each named by its tasks' types ("Measuring
 * Visit"; a Visit when they can't be named), its state as the schedule says it, and its time on the company's clock;
 * one waiting for the client's choice leads to where it is chosen, when told where.
 *
 * @example
 * const entries = writeVisitEntries(visits, "en", { timeZone: "Europe/Lisbon", tasks, taskTypes });
 */
export function writeVisitEntries(
  visits: readonly JobVisit[],
  locale: PlatformLocale,
  { timeZone, tasks, taskTypes, chooseHref }: VisitEntryOptions,
): WorkEntry[] {
  return visits.map(({ taskIds, appointment }) => {
    const names = [
      ...new Set(
        taskIds.flatMap((taskId) => {
          const name = taskTypes[tasks?.find((task) => task.id === taskId)?.taskTypeId ?? ""];
          return name ? [name] : [];
        }),
      ),
    ];
    const choosing = appointment.state === "tentative" && chooseHref;
    return {
      key: appointment.id,
      title: names.join(" · ") || say(WORK_AREA_WORDS.section.visit, locale),
      state: { text: stateWords(appointment.state, locale), tone: APPOINTMENT_TONE[appointment.state] },
      details: [formatTimeSpan(appointment, locale, timeZone)],
      ...(choosing
        ? {
            href: chooseHref(appointment.id),
            action: say(WORK_AREA_WORDS.empty.visitChoose, locale),
            primary: true,
          }
        : {}),
    };
  });
}
