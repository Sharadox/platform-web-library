import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobAddressPanelProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  job: Job;
  /** The job's client, whose addresses are offered. */
  client: JobClient;
  /** Whether the account may change the job (`job:write`); Change Address is disabled otherwise. */
  mayWrite: boolean;
}
