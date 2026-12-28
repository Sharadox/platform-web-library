import type { Kysely } from "kysely";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { cancelPaymentRequest } from "@sharadox/payment-web-library/payment-request-cancel";
import { sendPaymentRequest } from "@sharadox/payment-web-library/payment-request-send";
import { updatePaymentRequest } from "@sharadox/payment-web-library/payment-request-update";
import { createMoney } from "@sharadox/money-web-library/money";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** What adjusting a job's requests did. */
export type JobPaymentAdjustment =
  | { type: "none" }
  | { type: "updated"; paymentRequestId: string }
  | { type: "canceled"; paymentRequestId: string }
  | { type: "created"; paymentRequestId: string };

/**
 * Follows a change of a job's total (a change order applied) in its payment requests: the last request still owing
 * (neither paid nor canceled) takes the difference as a fixed amount, never below what it holds (a request left
 * owing nothing and holding nothing is canceled); with none, a rise becomes a new request of the difference for the
 * client, linked to the job and sent at once, and a fall is left to Finance (a refund). Answers what it did.
 *
 * @example
 * await adjustJobPayments(transaction, { jobId, difference: createMoney(12_000, "EUR") }, flow);
 */
export async function adjustJobPayments(
  database: Kysely<PlatformDatabase>,
  { jobId, difference }: { jobId: string; difference: Money },
  { server, options }: Pick<PlatformFlow, "server" | "options">,
): Promise<JobPaymentAdjustment> {
  if (difference.amount === 0) return { type: "none" };
  const payment = database as unknown as Kysely<PaymentDatabase>;
  const requests = await listJobPaymentRequests(database, jobId, options.payment);
  const open = requests
    .map(({ request }) => request)
    .filter((request) => request.state !== "paid" && request.state !== "canceled")
    .at(-1);
  if (open) {
    const amount = open.amount.amount + difference.amount;
    if (amount <= 0 && open.paid.amount === 0) {
      await cancelPaymentRequest(
        payment,
        { paymentRequestId: open.id, reason: "A change order lowered the job's total." },
        options.payment,
      );
      return { type: "canceled", paymentRequestId: open.id };
    }
    await updatePaymentRequest(
      payment,
      { paymentRequestId: open.id, amount: createMoney(Math.max(amount, open.paid.amount), difference.currency) },
      options.payment,
    );
    return { type: "updated", paymentRequestId: open.id };
  }
  if (difference.amount < 0) return { type: "none" };
  const { client_party_id: payerPartyId } = await database
    .selectFrom("job")
    .select("client_party_id")
    .where("id", "=", jobId)
    .executeTakeFirstOrThrow();
  const request = await createPaymentRequest(
    payment,
    { payerPartyId, amount: difference, dueDate: readPlatformToday(server) },
    options.payment,
  );
  await database.insertInto("job_payment_request").values({ job_id: jobId, payment_request_id: request.id }).execute();
  await sendPaymentRequest(payment, { paymentRequestId: request.id }, options.payment);
  return { type: "created", paymentRequestId: request.id };
}
