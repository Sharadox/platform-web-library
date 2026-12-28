import type { Page } from "@sharadox/interface-web-library/page/type";
import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";

/** Reads one operation's result: `screen.read` on the server, or the site's action unwrapped in the browser. */
export type JobRead = <Result>(name: string, input?: unknown) => Promise<Result>;

/** The `job-list` input the job screens send. */
export interface JobListInput {
  state?: JobState;
  clientPartyId?: string;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

/** A page of jobs, as `job-list` answers. */
export type JobPage = Page<JobSummary>;
