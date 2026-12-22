import { sql } from "kysely";
import { createMoney } from "@sharadox/money-web-library/money";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { readPaymentDocument } from "@sharadox/platform-web-library/payment-document-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * A payment's email to its payer, in the payer's language: `payment-received` (`subjectId` the payment) thanks for it,
 * `refund-sent` (`subjectId` the refund) tells of the refund; each with its amount and the number of the request it
 * paid (the first, when it paid several), leading to the client's work, with its legal document's PDF attached
 * (`readPaymentDocument`: the invoice-receipt, the credit note; it waits while the document is still being made). Null
 * for an unknown payment or refund.
 *
 * @example
 * const email = await readPaymentEmail(server, transaction, { identifier: "payment-received", audience: "client", subjectId: paymentId, jobId: null });
 */
export const readPaymentEmail: ClientEmailRead = async (server, database, message) => {
  const identifier = message.identifier as PlatformEmailIdentifier;
  const refund = identifier === "refund-sent";
  const { rows } = await sql<{ payer_party_id: string; amount: string; number: string | null }>`
    select payment.payer_party_id, ${refund ? sql`refund.amount` : sql`payment.amount`} as amount,
      (select payment_request.number from payment_allocation
        join payment_request on payment_request.id = payment_allocation.payment_request_id
        where payment_allocation.payment_id = payment.id
        order by payment_allocation.created_at, payment_request.number limit 1) as number
    from ${refund ? sql`refund join payment on payment.id = refund.payment_id where refund.id` : sql`payment where payment.id`}
      = ${message.subjectId}
  `.execute(database);
  const row = rows[0];
  if (!row) return null;
  const locale = await readPartyLanguage(server, row.payer_party_id, database);
  const { currency, timeZone } = server.configuration.company;
  const amount = createEmailFormat(locale, timeZone).money(createMoney(Number(row.amount), currency));
  const attachments = await readPaymentDocument(server, database, message, locale);
  return {
    identifier,
    partyId: row.payer_party_id,
    locale,
    values: { amount, ...(row.number ? { number: row.number } : {}) },
    page: { path: "work" },
    ...(attachments.length > 0 ? { attachments } : {}),
  };
};
