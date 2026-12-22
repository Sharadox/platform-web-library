import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface SchedulePageProperties {
  screen: PlatformScreen;
  /** The company's time zone (the configuration's `company.timeZone`). */
  timeZone: string;
  /** The configuration's `scheduling`: a slot's length and how many are offered at once. */
  scheduling: { slotMinutes: number; slotsOffered: number };
  /** Today in the company's time zone (`yyyy-mm-dd`); the real day unless told. */
  today?: string;
}
