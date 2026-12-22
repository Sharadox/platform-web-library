import { readAppointmentEmail } from "@sharadox/platform-web-library/appointment-email-read";
import { readApprovalEmail } from "@sharadox/platform-web-library/approval-email-read";
import { sendClientEmail } from "@sharadox/platform-web-library/client-email-send";
import { readCommissionEmail } from "@sharadox/platform-web-library/commission-email-read";
import { readJobEmail } from "@sharadox/platform-web-library/job-email-read";
import { readPartyEmail } from "@sharadox/platform-web-library/party-email-read";
import { readPaymentEmail } from "@sharadox/platform-web-library/payment-email-read";
import { readPaymentRequestEmail } from "@sharadox/platform-web-library/payment-request-email-read";
import { readQuotationEmail } from "@sharadox/platform-web-library/quotation-email-read";
import { sendStaffCommunication } from "@sharadox/platform-web-library/staff-communication-send";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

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
  "commission-earned": readCommissionEmail,
  "your-work-is-here": readPartyEmail,
  "lead-follow-up": readPartyEmail,
};

/**
 * The platform's `send` (P1's `PlatformMessageSend` seam): a message to a client or a referrer is written by its
 * reader (the quotation's, the payment request's…) and emailed (`sendClientEmail`); a message to staff goes to the
 * bells, and emails, of the Roles it concerns (`sendStaffCommunication`). Runs in the change's transaction, so a failed
 * send undoes the change that caused it.
 *
 * @example
 * const registry = createPlatformRegistry(server, { send: createPlatformMessageSend(server) });
 */
export function createPlatformMessageSend(server: PlatformServer): PlatformMessageSend {
  return async (message, transaction) => {
    if (message.audience === "staff") {
      await sendStaffCommunication(server, transaction, message);
      return;
    }
    const read = READERS[message.identifier as PlatformEmailIdentifier];
    const email = await read(server, transaction, message);
    if (email) await sendClientEmail(server, transaction, email);
  };
}
