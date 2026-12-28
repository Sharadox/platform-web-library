import type { ScheduleNames } from "@sharadox/schedule-web-library/appointment-card/type";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface AppointmentCardProperties {
  /** `staff`: the schedule's card with what the account may do; `client`: the times offered, to pick one. */
  mode: "staff" | "client";
  locale: PlatformLocale;
  /** The company's time zone: times show on its wall clock. */
  timeZone: string;
  appointmentId: string;
  /** The appointment (`appointment-read`), or its promise: the card shows at once, its values streaming in. */
  appointment: Promise<Appointment> | Appointment;
  /** What the visit is, in Title Case ("Curtain Installation · Job 1024"). */
  title: string;
  /** The address, in words. */
  address?: string;
  /** The names of the teams, people and vehicles it books. */
  names?: ScheduleNames;
  /** The configuration's slot length (`scheduling.slotMinutes`) and how many slots are offered at once. */
  durationMinutes: number;
  slotsOffered: number;
  /** Staff: whether the account may change it (`appointment:write`), or its promise; false unless told. */
  mayWrite?: Promise<boolean> | boolean;
  /** The site's server action. */
  perform: PlatformPerform;
}
