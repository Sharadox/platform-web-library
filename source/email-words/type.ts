/** The emails the platform writes to clients and referrers. */
export type PlatformEmailIdentifier =
  | "quotation-sent"
  | "quotation-follow-up"
  | "quotation-expiring"
  | "quotation-expired"
  | "quotation-accepted"
  | "payment-requested"
  | "payment-reminder"
  | "payment-received"
  | "refund-sent"
  | "approval-requested"
  | "approval-reminder"
  | "appointment-offered"
  | "appointment-confirmed"
  | "appointment-reminder"
  | "job-ready"
  | "job-delivered"
  | "review-request"
  | "referral-code-created"
  | "commission-earned"
  | "commission-paid"
  | "your-work-is-here"
  | "lead-follow-up";

/** The Communications the platform puts in staff's bells (and emails, where they keep them on). */
export type PlatformStaffIdentifier =
  | "job-accepted"
  | "slot-chosen"
  | "material-arrived"
  | "invoice-failed"
  | "invoice-queued"
  | "approval-answered"
  | "task-ready"
  | "party-link-ambiguous"
  | "dispute-opened"
  | "lead-created";

/** What an email's texts fill in, each already written in its language. */
export interface EmailValues {
  /** The company's name. */
  company: string;
  /** The thing's number (`LPD-2027-0001`, a payment request's `2027-0007`). */
  number?: string;
  /** The job's title. */
  title?: string;
  /** An amount (`451,25 €`). */
  amount?: string;
  /** A day (`21/12/2026`). */
  date?: string;
  /** A time (`10:00`). */
  time?: string;
  /** The person's name. */
  name?: string;
  /** A referral code (`ANA-7K2Q`). */
  code?: string;
}

/** One email's texts. */
export interface EmailText {
  subject: (values: EmailValues) => string;
  heading: (values: EmailValues) => string;
  paragraphs: (values: EmailValues) => string[];
  /** The label of the row leading to its page. */
  action: string;
}

/** Everything the platform's emails say, in one language. */
export interface EmailWords {
  /** The email's language tag (`en-GB`, `pt-PT`). */
  locale: string;
  emails: Readonly<Record<PlatformEmailIdentifier | PlatformStaffIdentifier, EmailText>>;
  /** The row labels. */
  number: string;
  job: string;
  amount: string;
  dueDate: string;
  date: string;
  time: string;
  address: string;
  /** The closing line above the company's name. */
  closing: string;
  /** The line at the foot of an email whose sending can be turned off. */
  disable: string;
}
