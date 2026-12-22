import type { ScheduleNames } from "@sharadox/schedule-web-library/appointment-card/type";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A visit task (a collection, delivery, installation or measuring) ready soon, and its appointment if it has one. */
export interface VisitTask {
  taskId: string;
  /** Its task type and job, in the reader's language ("Curtain Installation · Job 2027-0012"). */
  title: string;
  clientName: string;
  /** The day it can be done (`yyyy-mm-dd`), when known. */
  readyOn: string | null;
  appointmentId: string | null;
  appointment: Appointment | null;
}

export interface ToScheduleListProperties {
  locale: PlatformLocale;
  /** The company's time zone. */
  timeZone: string;
  /** The visit tasks without a confirmed appointment. */
  tasks: Promise<readonly VisitTask[]>;
  /** The names of what visits book. */
  names: Promise<ScheduleNames>;
  /** The configuration's slot length and how many slots are offered at once. */
  durationMinutes: number;
  slotsOffered: number;
  /** Whether the account may change appointments (`appointment:write`). */
  mayWrite: Promise<boolean>;
  perform: PlatformPerform;
}
