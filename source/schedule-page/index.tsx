import type { Absence, Appointment, Team, Vehicle } from "@sharadox/schedule-web-library/schedule/type";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { AbsenceView } from "@sharadox/platform-web-library/absence-view";
import { AppointmentCalendarView } from "@sharadox/platform-web-library/appointment-calendar-view";
import { calendarWindow } from "@sharadox/platform-web-library/calendar-window";
import { handled } from "@sharadox/platform-web-library/handled-promise";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { SCHEDULE_ACCESS } from "@sharadox/platform-web-library/schedule-access";
import { SCHEDULE_AREA_WORDS } from "@sharadox/platform-web-library/schedule-area-words";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";
import type { StaffName } from "@sharadox/platform-web-library/schedule-resource/type";
import { readScreenWays } from "@sharadox/platform-web-library/screen-way-read";
import { TeamView } from "@sharadox/platform-web-library/team-view";
import { ToScheduleList } from "@sharadox/platform-web-library/to-schedule-list";
import type { VisitTask } from "@sharadox/platform-web-library/to-schedule-list/type";
import { VehicleView } from "@sharadox/platform-web-library/vehicle-view";
import type { SchedulePageProperties } from "@sharadox/platform-web-library/schedule-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** A page of a list, as every list operation answers. */
interface Page<Item> {
  items: Item[];
}

/** Today on the company's wall clock (`yyyy-mm-dd`). */
const todayIn = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());

/**
 * The Schedule area's page (`/<locale>/schedule`), its sections in `SCHEDULE_SECTIONS`' order, each shown to the
 * accounts its ways allow (`SCHEDULE_ACCESS`), each in its own `Suspense`:
 *
 * - **Calendar** (`appointment-list` for the month around today, then each month moved to): day, week and month, the
 *   filter by team, person or vehicle; a visit chosen opens its `AppointmentCard`.
 * - **To Schedule** (`task-visit-list`): the visit tasks ready soon without a confirmed time, with Offer Slots and Set
 *   Time; its titles name the calendar's visits too.
 * - **Teams** (`team-list`, `staff-list`) and **Absences** (`absence-list` from today), for `staff:read`.
 * - **Vehicles** (`vehicle-list`, retired ones included): the company's vans.
 *
 * The names of what visits book come from the team, staff and vehicle lists the account may read (else left out).
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * <SchedulePage screen={screen} timeZone={configuration.company.timeZone} scheduling={configuration.scheduling} />
 */
export function SchedulePage({ screen, timeZone, scheduling, today = todayIn(timeZone) }: SchedulePageProperties) {
  const { locale, words, perform } = screen;
  const ways = readScreenWays(screen, SCHEDULE_ACCESS);
  const list = <Item,>(name: string, input: object = {}) =>
    handled(screen.read<Page<Item>>(name, input).then((page) => page.items));
  /** A list some section shows names from: what the account may read of it, else nothing. */
  const names = <Item,>(name: string, input: object = {}) => list<Item>(name, input).catch((): Item[] => []);
  const staffList = <Item,>(name: string, input: object = {}) =>
    ways.then((way) => (way.staff ? list<Item>(name, input) : []));
  const window = calendarWindow(today);
  const appointmentSeen = ways.then((way) => way.appointment);
  const staffSeen = ways.then((way) => way.staff);
  // Each part's reads only for an account that sees it (`appointment:read` for visits and vans): a hidden part holds
  // an empty list, never a refusal sent with the page.
  const appointmentList = <Item,>(name: string, input: object = {}) =>
    readAllowed(appointmentSeen, () => list<Item>(name, input), []);
  const visits = appointmentList<VisitTask>("task-visit-list");
  const teams = staffList<Team>("team-list");
  const vehicles = appointmentList<Vehicle>("vehicle-list", { includeRetired: true });
  const resources = Promise.all([
    teams.catch((): Team[] => []),
    ways.then((way) => (way.staff ? names<StaffName>("staff-list") : [])),
    vehicles.catch((): Vehicle[] => []),
  ]).then(([teamList, staff, vehicleList]) =>
    scheduleResources({ words, teams: teamList, staff, vehicles: vehicleList }),
  );
  const mayWrite = ways.then((way) => way.change);
  const card = { durationMinutes: scheduling.slotMinutes, slotsOffered: scheduling.slotsOffered, mayWrite, perform };
  const section = (key: keyof typeof SCHEDULE_AREA_WORDS.section) => ({
    id: key,
    title: say(SCHEDULE_AREA_WORDS.section[key], locale),
    description: say(SCHEDULE_AREA_WORDS.description[key], locale),
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  });
  const loading = say(PLATFORM_WORDS.common.loading, locale);
  return (
    <>
      <PageFollower />
      <MayShow allowed={appointmentSeen} loading={loading}>
        <PlatformSection {...section("calendar")}>
          <AppointmentCalendarView
            locale={locale}
            timeZone={timeZone}
            today={today}
            appointments={appointmentList<Appointment>("appointment-list", { from: window.from, to: window.to })}
            titles={visits
              .then((tasks) =>
                Object.fromEntries(
                  tasks.flatMap((task) => (task.appointmentId ? [[task.appointmentId, task.title]] : [])),
                ),
              )
              .catch(() => ({}))}
            resources={resources}
            {...card}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={appointmentSeen} loading={loading}>
        <PlatformSection {...section("to-schedule")}>
          <ToScheduleList
            locale={locale}
            timeZone={timeZone}
            tasks={handled(visits.then((tasks) => tasks.filter((task) => task.appointment?.state !== "confirmed")))}
            names={resources.then((resource) => resource.names)}
            {...card}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={staffSeen} loading={loading}>
        <PlatformSection {...section("team")}>
          <TeamView locale={locale} words={words} teams={teams} resources={resources} perform={perform} />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={appointmentSeen} loading={loading}>
        <PlatformSection {...section("vehicle")}>
          <VehicleView locale={locale} vehicles={vehicles} perform={perform} />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={staffSeen} loading={loading}>
        <PlatformSection {...section("absence")}>
          <AbsenceView
            locale={locale}
            today={today}
            absences={staffList<Absence>("absence-list", { from: today })}
            resources={resources}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
    </>
  );
}
