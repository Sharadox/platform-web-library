import type { Kysely } from "kysely";
import { listPaymentRequests } from "@sharadox/payment-web-library/payment-request-list";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { PaymentOptions } from "@sharadox/payment-web-library/payment/type";
import type { JobPaymentRequest } from "@sharadox/platform-web-library/job-payment-request-list/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * A job's payment requests (`job_payment_request`) in the order they were made, each with its state and money and
 * the moment of its schedule step.
 *
 * @example
 * const requests = await listJobPaymentRequests(transaction, jobId, options.payment);
 * requests.filter(({ moment }) => moment === "before-delivery");
 */
export async function listJobPaymentRequests(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  options: PaymentOptions,
): Promise<JobPaymentRequest[]> {
  const links = await database
    .selectFrom("job_payment_request as link")
    .leftJoin("payment_request_step as step", "step.payment_request_id", "link.payment_request_id")
    .select((expression) => [
      "link.payment_request_id",
      expression
        .exists(
          expression
            .selectFrom("payment_schedule_step_at_acceptance as mark")
            .whereRef("mark.payment_schedule_step_id", "=", "step.payment_schedule_step_id"),
        )
        .as("acceptance"),
      expression
        .exists(
          expression
            .selectFrom("payment_schedule_step_before_delivery as mark")
            .whereRef("mark.payment_schedule_step_id", "=", "step.payment_schedule_step_id"),
        )
        .as("before_delivery"),
      expression
        .exists(
          expression
            .selectFrom("payment_schedule_step_on_delivery as mark")
            .whereRef("mark.payment_schedule_step_id", "=", "step.payment_schedule_step_id"),
        )
        .as("on_delivery"),
    ])
    .where("link.job_id", "=", jobId)
    .orderBy("link.id")
    .execute();
  if (links.length === 0) return [];
  const { items } = await listPaymentRequests(
    database as unknown as Kysely<PaymentDatabase>,
    { paymentRequestIds: links.map((link) => link.payment_request_id), limit: 100 },
    options,
  );
  const requests = new Map(items.map((request) => [request.id, request]));
  return links.map((link) => ({
    request: requests.get(link.payment_request_id)!,
    moment: link.acceptance
      ? "acceptance"
      : link.before_delivery
        ? "before-delivery"
        : link.on_delivery
          ? "on-delivery"
          : null,
  }));
}
