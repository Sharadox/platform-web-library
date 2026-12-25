import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** An address as `party-read` gives it. */
export interface JobAddress {
  id: string;
  line1: string;
  line2?: string;
  postalCode: string;
  locality: string;
  countryCode: string;
}

/** The job's client as the summary shows it (`party-read`). */
export interface JobClient {
  id: string;
  name: string;
  addresses: readonly JobAddress[];
}

export interface JobSummaryProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  job: Promise<Job>;
  /** Its client (`party-read`): its name and addresses; null for an account that can't read it (left out). */
  client: Promise<JobClient | null>;
  /** Whether the account may plan (`priority:write`: start, deadline, priority). */
  mayPlan: Promise<boolean>;
  /** Whether it may change the job (`job:write`: the estimated finish). */
  mayWrite: Promise<boolean>;
  /**
   * Whether it draws the number and title as the page's heading; yes unless told. A page with its own header (the
   * job's `JobDetail`) says no: the name is then never repeated.
   */
  heading?: boolean;
}

export interface JobSummaryFallbackProperties {
  locale: PlatformLocale;
  /** As the summary's `heading`: `false` under a detail's header, whose name is never repeated (no first card). */
  heading?: boolean;
}
