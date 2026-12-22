import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { JobPage } from "@sharadox/platform-web-library/job-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobListSectionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The states it lists, one after the other (Accepted and Booked: two). */
  states: readonly JobState[];
  /** Its first page, on its way (`readJobStatesPage`). */
  first: Promise<JobPage>;
  /** The first page's clients' names by id, on their way (`readPartyNames`). */
  names: Promise<Record<string, string>>;
}

export interface JobListSectionFallbackProperties {
  locale: PlatformLocale;
  /** Whether the table has a State column (a section of several states). */
  showState: boolean;
}
