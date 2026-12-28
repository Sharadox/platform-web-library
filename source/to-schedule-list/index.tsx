"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { INTL_LOCALE } from "@sharadox/schedule-web-library/time-span-format";
import { AppointmentCard } from "@sharadox/platform-web-library/appointment-card";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { SCHEDULE_AREA_WORDS } from "@sharadox/platform-web-library/schedule-area-words";
import { VisitBookAction } from "@sharadox/platform-web-library/visit-book-action";
import type { ToScheduleListProperties, VisitTask } from "@sharadox/platform-web-library/to-schedule-list/type";
import styles from "./index.module.scss";

const WORDS = SCHEDULE_AREA_WORDS.toSchedule;

/** The list once the tasks, the names and the account's ways are in. */
function LoadedList({ locale, timeZone, tasks, names, mayWrite, ...card }: ToScheduleListProperties) {
  const given = use(tasks);
  const named = use(names);
  const writes = use(mayWrite);
  if (given.length === 0)
    return (
      <Card>
        <EmptyState
          icon="calendar"
          title={say(WORDS.nothing, locale)}
          description={say(WORDS.nothingText, locale)}
          compact
        />
      </Card>
    );
  const day = new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: "medium", timeZone: "UTC" });
  const details = (task: VisitTask) => (
    <dl className={styles.details}>
      <div>
        <dt>{say(WORDS.client, locale)}</dt>
        <dd>{task.clientName}</dd>
      </div>
      {task.readyOn && (
        <div>
          <dt>{say(WORDS.readyOn, locale)}</dt>
          <dd>{day.format(new Date(`${task.readyOn}T00:00:00Z`))}</dd>
        </div>
      )}
    </dl>
  );
  return (
    <ul className={styles.tasks}>
      {given.map((task) => (
        <li key={task.taskId} className={styles.task}>
          {task.appointmentId && task.appointment ? (
            <>
              {details(task)}
              <AppointmentCard
                mode="staff"
                locale={locale}
                timeZone={timeZone}
                appointmentId={task.appointmentId}
                appointment={task.appointment}
                title={task.title}
                names={named}
                mayWrite={writes}
                {...card}
              />
            </>
          ) : (
            <Card title={task.title} description={null}>
              <div className={styles.none}>
                <StatusBadge tone="warning">{say(WORDS.noVisit, locale)}</StatusBadge>
                {details(task)}
                {writes && (
                  <VisitBookAction
                    locale={locale}
                    timeZone={timeZone}
                    taskId={task.taskId}
                    durationMinutes={card.durationMinutes}
                    slotsOffered={card.slotsOffered}
                    perform={card.perform}
                  />
                )}
              </div>
            </Card>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * The Schedule page's To Schedule: the visit tasks ready soon without a confirmed time, each with its client and the
 * day it is ready, and its appointment's card (`AppointmentCard`) with Offer Slots (the client picks) and Set Time for
 * an account that may (`appointment:write`), or "No Visit Yet" with Offer Slots and Set Time that book its first
 * visit (`VisitBookAction`, `task-appointment-create`).
 *
 * @example
 * <ToScheduleList locale="en" timeZone="Europe/Lisbon" tasks={tasks} names={names} durationMinutes={120} slotsOffered={3} mayWrite={may} perform={screen.perform} />
 */
export function ToScheduleList(properties: ToScheduleListProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedList {...properties} />
    </Suspense>
  );
}
