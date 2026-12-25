import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** One section of the job list: its key (the side menu's), its words and the states it lists, in order. */
export interface JobListGroup {
  key: string;
  label: PlatformText;
  /** What the jobs of this stage are, under its title, in plain words. */
  text: PlatformText;
  states: readonly JobState[];
  /** Only open states (`OPEN_JOB_STATES`): readable with `open-job:read` too; the others need `job:read`. */
  open: boolean;
}

export interface JobListPageProperties {
  screen: PlatformScreen;
}
