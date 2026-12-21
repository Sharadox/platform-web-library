import type { Kysely } from "kysely";
import { sendPaymentRequest } from "@sharadox/payment-web-library/payment-request-send";
import { updatePaymentRequest } from "@sharadox/payment-web-library/payment-request-update";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { PaymentScheduleMoment } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Sends a job's requests of one schedule moment still in draft (the deposit at acceptance, the rest before or on
 * delivery), each due today at the earliest (a due date already past moves to today), and answers their ids. Sending
 * tells the flow `payment-request-sent` (the email, the reminders). Run in the transaction of what made them due.
 *
 * @example
 * await sendJobPaymentRequests(transaction, { jobId, moment: "before-delivery" }, flow);
 */
export async function sendJobPaymentRequests(
  database: Kysely<PlatformDatabase>,
  { jobId, moment }: { jobId: string; moment: PaymentScheduleMoment },
  { server, options }: Pick<PlatformFlow, "server" | "options">,
): Promise<string[]> {
  const payment = database as unknown as Kysely<PaymentDatabase>;
  const today = readPlatformToday(server);
  const due = (await listJobPaymentRequests(database, jobId, options.payment)).filter(
    (entry) => entry.moment === moment && entry.request.state === "draft",
  );
  for (const { request } of due) {
    if (request.dueDate < today)
      await updatePaymentRequest(payment, { paymentRequestId: request.id, dueDate: today }, options.payment);
    await sendPaymentRequest(payment, { paymentRequestId: request.id }, options.payment);
  }
  return due.map(({ request }) => request.id);
}
