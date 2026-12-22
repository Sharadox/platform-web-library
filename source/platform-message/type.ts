import type { Kysely } from "kysely";
import type { PlatformEmailIdentifier, PlatformStaffIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * What the flow tells people, by the identifier of its email or Communication (the plan's "Emails and
 * Communications"): an email to a client or a referrer (`PlatformEmailIdentifier`, reminders included), or a
 * Communication to staff (`PlatformStaffIdentifier`).
 */
export type PlatformMessageIdentifier = PlatformEmailIdentifier | PlatformStaffIdentifier;

/** Who a message is for: the job's client, a referrer, or the staff whose Roles it concerns. */
export type PlatformMessageAudience = "client" | "referrer" | "staff";

/**
 * One message for the application to write and send (its words, language, layout and recipients are the
 * application's): what happened, to whom, about which thing (`subjectId`: the quotation, payment request, payment,
 * refund, approval, appointment, job, commission, party, lead, task, supplier order, invoice or party choice) and which job, when there is one.
 */
export interface PlatformMessage {
  identifier: PlatformMessageIdentifier;
  audience: PlatformMessageAudience;
  subjectId: string;
  jobId: string | null;
  /**
   * How many times its delivery failed or waited before (`deliverPlatformMessages` gives it): a reader waiting for a
   * document (`MessageWait`) sends without it on the last attempt.
   */
  attempt?: number;
}

/**
 * Tells of a message in the change's own transaction (or, for an invoice's events, after it was stored, on the
 * server's database): the platform's (`createPlatformMessageSend`) writes it to the outbox, sent once the change
 * committed (`deliverPlatformMessages`), so a failed email never undoes the change, nor is a change rolled back told.
 */
export type PlatformMessageSend = (message: PlatformMessage, transaction: Kysely<PlatformDatabase>) => Promise<void>;
