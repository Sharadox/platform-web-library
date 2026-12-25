import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { JobState } from "@sharadox/work-web-library/job-state/type";

/** One stage the job list shows: its key (the address's `?stage=`), its words, the states it lists, in order. */
export interface JobListStage {
  key: string;
  label: PlatformText;
  /** What the stage holds, under its title. */
  description: PlatformText;
  states: readonly JobState[];
  /** Only open states (`OPEN_JOB_STATES`): readable with `open-job:read` too; the others need `job:read`. */
  open: boolean;
}

export interface JobListPageProperties {
  screen: PlatformScreen;
  /** The stage shown (`?stage=` of the address); the open jobs when absent or unknown. */
  stage?: string;
}
