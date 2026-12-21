import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * What the flow tells people, by the identifier of its email or Communication (the plan's "Emails and
 * Communications"): to the client (`quotation-accepted`, `payment-requested`, `payment-received`, `refund-sent`,
 * `appointment-offered`, `appointment-confirmed`, `job-ready`, `job-delivered`), to the referrer
 * (`commission-earned`), or to staff (`job-accepted`, `slot-chosen`, `material-arrived`, `invoice-failed`).
 */
export type PlatformMessageIdentifier =
  | "quotation-accepted"
  | "job-accepted"
  | "payment-requested"
  | "payment-received"
  | "refund-sent"
  | "appointment-offered"
  | "appointment-confirmed"
  | "slot-chosen"
  | "job-ready"
  | "job-delivered"
  | "commission-earned"
  | "material-arrived"
  | "invoice-failed";

/** Who a message is for: the job's client, a referrer, or the staff whose Roles it concerns. */
export type PlatformMessageAudience = "client" | "referrer" | "staff";

/**
 * One message for the application to write and send (its words, language, layout and recipients are the
 * application's): what happened, to whom, about which thing (`subjectId`: the quotation, payment request, payment,
 * refund, appointment, commission, supplier order or invoice) and which job, when there is one.
 */
export interface PlatformMessage {
  identifier: PlatformMessageIdentifier;
  audience: PlatformMessageAudience;
  subjectId: string;
  jobId: string | null;
}

/**
 * Sends a message in the change's own transaction (a throw undoes the change), or, for an invoice's events, after
 * it was stored (on the server's database).
 */
export type PlatformMessageSend = (message: PlatformMessage, transaction: Kysely<PlatformDatabase>) => Promise<void>;
