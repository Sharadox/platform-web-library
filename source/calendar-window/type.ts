/** The time a calendar reads its appointments for: a month, a week either side. */
export interface CalendarWindow {
  /** `yyyy-mm`. */
  month: string;
  /** Its start, as ISO text (what `appointment-list` takes: a `Date` is refused as input). */
  from: string;
  /** Its end, as ISO text. */
  to: string;
}
