"use client";
import { Suspense, use, useState } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { AppointmentCalendar } from "@sharadox/schedule-web-library/appointment-calendar";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import { AppointmentCard } from "@sharadox/platform-web-library/appointment-card";
import { calendarWindow } from "@sharadox/platform-web-library/calendar-window";
import { resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import { SCHEDULE_AREA_WORDS } from "@sharadox/platform-web-library/schedule-area-words";
import type { ScheduleResources } from "@sharadox/platform-web-library/schedule-resource/type";
import type { AppointmentCalendarViewProperties } from "@sharadox/platform-web-library/appointment-calendar-view/type";
import styles from "./index.module.scss";

/** An appointment as an answer may carry it (its times as ISO text once sent as JSON), with its times as `Date`s. */
const withTimes = (appointment: Appointment): Appointment => ({
  ...appointment,
  startsAt: new Date(appointment.startsAt),
  endsAt: new Date(appointment.endsAt),
});

type ViewProperties = Omit<AppointmentCalendarViewProperties, "appointments" | "titles" | "resources"> & {
  /** The visits, or (the fallback) the promise of them, for the calendar's own skeleton until they are in. */
  appointments: readonly Appointment[] | Promise<readonly Appointment[]>;
  titles: Readonly<Record<string, string>>;
  resources?: ScheduleResources;
};

/** The calendar and, under it, the visit chosen. */
function View({
  locale,
  timeZone,
  today,
  appointments: given,
  titles,
  resources,
  perform,
  mayWrite,
  ...card
}: ViewProperties) {
  const [month, setMonth] = useState<{ month: string; appointments: readonly Appointment[] }>();
  const [chosen, setChosen] = useState<string>();
  const appointments = month?.appointments ?? given;
  const shown = new Map(
    (appointments instanceof Promise ? [] : appointments).map((appointment) => [appointment.id, appointment]),
  );
  const visit = chosen ? shown.get(chosen) : undefined;
  const titleOf = (appointment: Appointment) =>
    titles[appointment.id] ?? say(SCHEDULE_AREA_WORDS.calendar.visit, locale);
  const read = async (date: string) => {
    const window = calendarWindow(date);
    if (window.month === (month?.month ?? calendarWindow(today).month)) return;
    const answer = await perform("appointment-list", { from: window.from, to: window.to });
    const items = resultOf<{ items: Appointment[] }>(answer)?.items;
    if (items) setMonth({ month: window.month, appointments: items.map(withTimes) });
  };
  return (
    <div className={styles.view}>
      <Card>
        <AppointmentCalendar
          locale={locale}
          timeZone={timeZone}
          appointments={appointments}
          titleOf={titleOf}
          onSelect={setChosen}
          {...(resources && { teams: resources.teams, people: resources.people, vehicles: resources.vehicles })}
          defaultView="month"
          defaultDate={today}
          today={today}
          onDateChange={read}
        />
      </Card>
      {visit ? (
        <AppointmentCard
          key={visit.id}
          mode="staff"
          locale={locale}
          timeZone={timeZone}
          appointmentId={visit.id}
          appointment={visit}
          title={titleOf(visit)}
          names={resources!.names}
          mayWrite={mayWrite}
          perform={perform}
          {...card}
        />
      ) : (
        <p className={styles.hint}>{say(SCHEDULE_AREA_WORDS.calendar.choose, locale)}</p>
      )}
    </div>
  );
}

/** The calendar once its visits, their titles and the names are in. */
function LoadedView({ appointments, titles, resources, ...properties }: AppointmentCalendarViewProperties) {
  return <View {...properties} appointments={use(appointments)} titles={use(titles)} resources={use(resources)} />;
}

/**
 * The Schedule page's Calendar: schedule-web-library's appointment calendar (day, week, month, on the company's wall
 * clock; the filter by team, person or vehicle) on interface's `Calendar`, its visits titled by their tasks, reading
 * each month's visits (`appointment-list`) as the reader moves to it; a visit chosen opens its `AppointmentCard`
 * under it, with what the account may do (Confirm, Mark Done, Offer Slots, Set Time, Cancel Visit).
 *
 * @example
 * <AppointmentCalendarView locale="en" timeZone="Europe/Lisbon" today="2027-01-11" appointments={month} titles={titles} resources={resources} durationMinutes={120} slotsOffered={3} mayWrite={may} perform={screen.perform} />
 */
export function AppointmentCalendarView(properties: AppointmentCalendarViewProperties) {
  return (
    // The fallback's calendar waits on the same visits (never a promise that doesn't settle: the server's HTML stream
    // would stay open with it).
    <Suspense
      fallback={<View {...properties} appointments={properties.appointments} titles={{}} resources={undefined} />}
    >
      <LoadedView {...properties} />
    </Suspense>
  );
}
