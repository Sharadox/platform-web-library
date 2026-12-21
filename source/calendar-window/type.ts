/** The time a calendar reads its appointments for: a month, a week either side. */
export interface CalendarWindow {
  /** `yyyy-mm`. */
  month: string;
  from: Date;
  to: Date;
}
