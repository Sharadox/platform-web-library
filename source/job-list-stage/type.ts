import type { JobListStage } from "@sharadox/platform-web-library/job-list-page/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobListStageSelectProperties {
  locale: PlatformLocale;
  /** The stage shown. */
  value: string;
  /** The stages the account may choose, on their way (an account reading only open jobs: the open ones). */
  stages: Promise<readonly JobListStage[]>;
}
