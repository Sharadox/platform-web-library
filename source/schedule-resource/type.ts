import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { CalendarResource } from "@sharadox/schedule-web-library/appointment-calendar/type";
import type { ScheduleNames } from "@sharadox/schedule-web-library/appointment-card/type";
import type { Team, Vehicle } from "@sharadox/schedule-web-library/schedule/type";

/** A staff member as `staff-list` gives it. */
export interface StaffName {
  id: string;
  name: string;
  /** The Account it is linked to: what teams, visits and absences name. */
  accountId: string | null;
}

export interface ScheduleResourceInput {
  words: IdentifierWords;
  teams: readonly Team[];
  staff: readonly StaffName[];
  vehicles: readonly Vehicle[];
}

/** The names of what visits book, and the calendar's filters. */
export interface ScheduleResources {
  names: Required<ScheduleNames>;
  teams: CalendarResource[];
  people: CalendarResource[];
  /** The fleet still in use. */
  vehicles: CalendarResource[];
}
