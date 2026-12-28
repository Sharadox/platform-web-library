import type { Absence } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ScheduleResources } from "@sharadox/platform-web-library/schedule-resource/type";

export interface AbsenceViewProperties {
  locale: PlatformLocale;
  /** Today in the company's time zone (`yyyy-mm-dd`): no absence starts before it. */
  today: string;
  /** The absences from today on (`absence-list`). */
  absences: Promise<readonly Absence[]>;
  /** The staff, with their names. */
  resources: Promise<ScheduleResources>;
  perform: PlatformPerform;
}
