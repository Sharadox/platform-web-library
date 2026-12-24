import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { WorkEntry } from "@sharadox/platform-web-library/work-entry-list/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The client's own things, as the registry answers them (each narrowed to the account's Parties). */
export interface WorkEntrySource {
  locale: PlatformLocale;
  jobs: readonly JobSummary[];
  quotations: readonly QuotationSummary[];
  requests: readonly ShownPaymentRequest[];
  /** The approvals waiting for the client (sent). */
  approvals: readonly ApprovalSummary[];
  /** The visits booked for the client's jobs (`appointment-client-list`): those with times offered wait for a choice. */
  appointments?: readonly { appointment: Pick<Appointment, "id" | "state" | "slots"> }[];
  /** How document numbers are written (`PlatformScreen`'s `numberingStyle`): their full names unless told. */
  numberingStyle?: NumberingStyle;
}

/** Your Work's lists, as cards. */
export interface WorkEntries {
  /** Quotations to answer, payments due, approvals and visit times waiting: the most pressing first. */
  toDo: WorkEntry[];
  /** Accepted, booked, in progress or delivered, newest first. */
  active: WorkEntry[];
  /** Closed or canceled. */
  past: WorkEntry[];
  /** Every quotation, newest first. */
  quotations: WorkEntry[];
}
