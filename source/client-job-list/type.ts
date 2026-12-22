import type { Page } from "@sharadox/interface-web-library/page/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientJobListProperties {
  locale: PlatformLocale;
  /** The client whose jobs these are (the next pages' `clientPartyId`). */
  clientPartyId: string;
  /** Whether the account may read jobs, on its way. */
  allowed: Promise<boolean>;
  /** The first page (`job-list` of the client), on its way; an empty page when the account may not read jobs. */
  jobs: Promise<Page<JobSummary>>;
  /** The site's server action: reads the next pages. */
  perform: PlatformPerform;
}
