import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ScheduleResources } from "@sharadox/platform-web-library/schedule-resource/type";

export interface AppointmentCalendarViewProperties {
  locale: PlatformLocale;
  /** The company's time zone. */
  timeZone: string;
  /** Today in the company's time zone (`yyyy-mm-dd`): the day the calendar opens on. */
  today: string;
  /** The appointments of today's `calendarWindow` (`appointment-list`). */
  appointments: Promise<readonly Appointment[]>;
  /** Each appointment's title by its id ("Curtain Installation · Job 2027-0012"); "Visit" for the others. */
  titles: Promise<Readonly<Record<string, string>>>;
  /** The names of what visits book, and the filters. */
  resources: Promise<ScheduleResources>;
  /** The configuration's slot length and how many slots are offered at once. */
  durationMinutes: number;
  slotsOffered: number;
  /** Whether the account may change appointments (`appointment:write`). */
  mayWrite: Promise<boolean>;
  perform: PlatformPerform;
}
