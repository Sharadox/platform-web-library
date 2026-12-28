import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobReferralActionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The job (`job-read`): its id, and its state (a code is set or removed only before acceptance). */
  job: Promise<Pick<Job, "id" | "state">>;
  /** Whether a referral code is on the job already (then Remove Code instead of Set Code). */
  hasCode: Promise<boolean>;
  /** Whether the account may change the job's referral (`referral:write` or `job:write`); no buttons otherwise. */
  mayWrite: Promise<boolean>;
}
