import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of the job list: its key (the side menu's), its words and the states it lists, in order. */
export interface JobListGroup {
  key: string;
  label: PlatformText;
  states: readonly JobState[];
}

export interface JobListPageProperties {
  screen: PlatformScreen;
}
