import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkJobStatusProperties {
  locale: PlatformLocale;
  /** The job (`job-read`), on its way. */
  job: Promise<Job>;
}
