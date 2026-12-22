import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface VisitBookActionProperties {
  locale: PlatformLocale;
  /** The company's time zone: the forms show its wall clock. */
  timeZone: string;
  /** The visit task to book. */
  taskId: string;
  /** The configuration's slot length, and how many slots are offered at once. */
  durationMinutes: number;
  slotsOffered: number;
  perform: PlatformPerform;
}
