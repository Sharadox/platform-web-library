import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { issueMessageDocuments } from "@sharadox/platform-web-library/message-document-issue";
import { MESSAGE_ATTEMPTS } from "@sharadox/platform-web-library/message-wait";
import { readAppointmentEmail } from "@sharadox/platform-web-library/appointment-email-read";
import { readApprovalEmail } from "@sharadox/platform-web-library/approval-email-read";
import { sendClientEmail } from "@sharadox/platform-web-library/client-email-send";
import { readCommissionEmail } from "@sharadox/platform-web-library/commission-email-read";
import { readJobEmail } from "@sharadox/platform-web-library/job-email-read";
import { readPartyEmail } from "@sharadox/platform-web-library/party-email-read";
import { readPaymentEmail } from "@sharadox/platform-web-library/payment-email-read";
import { readPaymentRequestEmail } from "@sharadox/platform-web-library/payment-request-email-read";
import { readQuotationEmail } from "@sharadox/platform-web-library/quotation-email-read";
import { readReferralCodeEmail } from "@sharadox/platform-web-library/referral-code-email-read";
import { sendStaffCommunication } from "@sharadox/platform-web-library/staff-communication-send";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type {
  PlatformMessageDelivered,
  PlatformMessageDeliverInput,
} from "@sharadox/platform-web-library/platform-message-deliver/type";
import type {
  PlatformMessage,
  PlatformMessageAudience,
  PlatformMessageIdentifier,
} from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

export { MESSAGE_ATTEMPTS } from "@sharadox/platform-web-library/message-wait";

/** How long a failure's reason may be, as kept. */
const ERROR_LENGTH = 1000;

/** Which reader writes each email to a client or a referrer. */
const READERS: Readonly<Record<PlatformEmailIdentifier, ClientEmailRead>> = {
  "quotation-sent": readQuotationEmail,
  "quotation-follow-up": readQuotationEmail,
  "quotation-expiring": readQuotationEmail,
  "quotation-expired": readQuotationEmail,
  "quotation-accepted": readQuotationEmail,
  "payment-requested": readPaymentRequestEmail,
  "payment-reminder": readPaymentRequestEmail,
  "payment-received": readPaymentEmail,
  "refund-sent": readPaymentEmail,
  "approval-requested": readApprovalEmail,
  "approval-reminder": readApprovalEmail,
  "appointment-offered": readAppointmentEmail,
  "appointment-confirmed": readAppointmentEmail,
  "appointment-reminder": readAppointmentEmail,
  "job-ready": readJobEmail,
  "job-delivered": readJobEmail,
  "review-request": readJobEmail,
  "referral-code-created": readReferralCodeEmail,
  "commission-earned": readCommissionEmail,
  "commission-paid": readCommissionEmail,
  "your-work-is-here": readPartyEmail,
  "lead-follow-up": readPartyEmail,
};

/**
 * Sends one message now, in `database` (a transaction): a message to a client or a referrer is written by its reader
 * (the quotation's, the payment request's…) and emailed (`sendClientEmail`); a message to staff goes to the bells, and
 * emails, of the Roles it concerns (`sendStaffCommunication`). `deliverPlatformMessages` calls it for each message of
 * the outbox; nothing else should, as it isn't recorded sent.
 *
 * @example
 * await sendPlatformMessage(server, transaction, { identifier: "job-ready", audience: "client", subjectId: jobId, jobId });
 */
export async function sendPlatformMessage(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  message: PlatformMessage,
): Promise<void> {
  if (message.audience === "staff") {
    await sendStaffCommunication(server, database, message);
    return;
  }
  const read = READERS[message.identifier as PlatformEmailIdentifier];
  const email = await read(server, database, message);
  if (email) await sendClientEmail(server, database, email);
}

/** The message `id` as the flow wrote it, locked for this transaction; undefined when another holds it or it was sent. */
async function claimMessage(database: Kysely<PlatformDatabase>, id: string): Promise<PlatformMessage | undefined> {
  const row = await database
    .selectFrom("message")
    .select(["id", "identifier", "subject_id"])
    .where("id", "=", id)
    .forUpdate()
    .skipLocked()
    .executeTakeFirst();
  if (!row) return undefined;
  // Read again once locked: another delivery may have sent it between the list and the lock.
  const { rows } = await sql<{
    audience: PlatformMessageAudience;
    job_id: string | null;
    sent: boolean;
    attempt: number;
  }>`
    select
      case when exists (select 1 from message_staff where message_id = ${id}) then 'staff'
        when exists (select 1 from message_referrer where message_id = ${id}) then 'referrer'
        else 'client' end as audience,
      (select job_id from message_job where message_id = ${id}) as job_id,
      exists (select 1 from message_sent where message_id = ${id}) as sent,
      (select count(*)::integer from message_send_failed where message_id = ${id}) as attempt
  `.execute(database);
  const { audience, job_id: jobId, sent, attempt } = rows[0]!;
  if (sent) return undefined;
  const identifier = row.identifier as PlatformMessageIdentifier;
  return { identifier, audience, subjectId: row.subject_id, jobId, attempt };
}

/**
 * Sends the outbox's messages (what the flow wrote with its changes, `createPlatformMessageSend`), oldest first, each
 * in its own transaction once its change committed: it is locked (two deliveries never send the same one), sent
 * (`sendPlatformMessage`) and marked sent (`message_sent`) together, so each is sent once, and a message that needs no
 * email (nothing left to say, no address) counts as sent. The invoices a message attaches are issued at their provider
 * first, when still drafts (`issueMessageDocuments`). A failure is kept (`message_send_failed`, with its reason)
 * and undoes only that message's attempt. Without `retry` it sends only the messages never tried (call it after every
 * change: `runPlatformOperation` does); with `retry` (the hourly run) also those that failed fewer than
 * `MESSAGE_ATTEMPTS` times; a reader waiting for a document (`MessageWait`) counts as a failure, and its message is
 * given how many it had (`attempt`), so its last attempt goes without. Answers how many were sent and how many failed.
 *
 * @example
 * const { sent, failed } = await deliverPlatformMessages(server, { retry: true });
 */
export async function deliverPlatformMessages(
  server: PlatformServer,
  { retry = false, limit = 50 }: PlatformMessageDeliverInput = {},
): Promise<PlatformMessageDelivered> {
  const { database } = server;
  const pending = await database
    .selectFrom("message")
    .select(["id", "identifier", "subject_id"])
    .where((expression) =>
      expression.not(
        expression.exists(
          expression.selectFrom("message_sent").select("id").whereRef("message_sent.message_id", "=", "message.id"),
        ),
      ),
    )
    .where(
      (expression) =>
        expression
          .selectFrom("message_send_failed")
          .select((count) => count.fn.countAll<number>().as("count"))
          .whereRef("message_send_failed.message_id", "=", "message.id"),
      "<",
      retry ? MESSAGE_ATTEMPTS : 1,
    )
    .orderBy("id")
    .limit(limit)
    .execute();
  const delivered: PlatformMessageDelivered = { sent: 0, failed: 0 };
  for (const { id, identifier, subject_id: subjectId } of pending) {
    try {
      // The documents it attaches are issued first, outside its transaction (a provider call never holds one).
      await issueMessageDocuments(server, { identifier: identifier as PlatformMessageIdentifier, subjectId });
      const sent = await inTransaction(database, async (transaction) => {
        const message = await claimMessage(transaction, id);
        if (!message) return false;
        await sendPlatformMessage(server, transaction, message);
        await transaction.insertInto("message_sent").values({ message_id: id }).execute();
        return true;
      });
      if (sent) delivered.sent++;
    } catch (error) {
      const reason = (error instanceof Error ? error.message : String(error)).slice(0, ERROR_LENGTH) || "unknown";
      await database.insertInto("message_send_failed").values({ message_id: id, error_text: reason }).execute();
      delivered.failed++;
    }
  }
  return delivered;
}
