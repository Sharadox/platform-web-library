import type { ReactNode } from "react";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { JobClient } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A job's tabs, in order. */
export type JobTab = "overview" | "tasks" | "materials" | "money" | "notes" | "history";

/** What the account may do on the job's page, which decides its tabs and its actions. */
export interface JobDetailWays {
  /** Money: quotations, approvals, payments, invoices or the referral. */
  money: boolean;
  /** History: what happened (`report:read`) or the time spent (`time-entry:read`). */
  history: boolean;
  /** Add Note (`job:write`, or the workshop's `assigned-task:write`). */
  note: boolean;
  /** Change Address (`job:write`). */
  write: boolean;
}

export interface JobDetailProperties {
  locale: PlatformLocale;
  /** The site's action, for More's Add Note and Change Address dialogs. */
  perform: PlatformPerform;
  /** The job (`job-read`), on its way; null (refused, or no such job): the header names no job and offers nothing. */
  job: Promise<Job | null>;
  /** Its client (`party-read`), on its way; null when the account can't read it. */
  client: Promise<JobClient | null>;
  /** What the account may do, on its way (`screen.may`). */
  ways: Promise<JobDetailWays>;
  /** Each tab's sections, drawn on the server. */
  panels: Readonly<Record<JobTab, ReactNode>>;
}
