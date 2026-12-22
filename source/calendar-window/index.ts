import type { CalendarWindow } from "@sharadox/platform-web-library/calendar-window/type";

const DAY = 86_400_000;

/**
 * The time the schedule's calendar reads appointments for around a day (`appointment-list`, at most 62 days): its
 * month, from a week before the first to six weeks after it, so the day, week and month views of any day of that
 * month show without reading again.
 *
 * @example
 * calendarWindow("2027-01-12"); // { month: "2027-01", from: "2026-12-25T00:00:00.000Z", to: "2027-02-12T00:00:00.000Z" }
 */
export function calendarWindow(date: string): CalendarWindow {
  const month = date.slice(0, 7);
  const first = new Date(`${month}-01T00:00:00.000Z`).getTime();
  return { month, from: new Date(first - 7 * DAY).toISOString(), to: new Date(first + 42 * DAY).toISOString() };
}
