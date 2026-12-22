import { sql, type Kysely } from "kysely";
import { createMoney } from "@sharadox/money-web-library/money";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * What a referred job's commission is computed on: the job's net now (after every discount, without tax) less the
 * net share of what refunds gave back from its payment requests (each refunded euro counts as net in the job's own
 * proportion of net to total; nothing refunded, nothing taken), never below zero. Throws work-web-library's `item-unpriced` while an active item has
 * no price.
 *
 * @example
 * const base = await readJobCommissionBase(transaction, jobId, flow);
 */
export async function readJobCommissionBase(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  { options }: Pick<PlatformFlow, "options">,
): Promise<Money> {
  const { net, total } = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work);
  const {
    rows: [{ refunded }],
  } = (await sql<{ refunded: string }>`
    select coalesce(sum(refund_allocation.amount), 0)::text as refunded
    from refund_allocation
    join refund_succeeded on refund_succeeded.refund_id = refund_allocation.refund_id
    join payment_allocation on payment_allocation.id = refund_allocation.payment_allocation_id
    join job_payment_request on job_payment_request.payment_request_id = payment_allocation.payment_request_id
    where job_payment_request.job_id = ${jobId}`.execute(database)) as { rows: [{ refunded: string }] };
  const refundedNet = Number(refunded) === 0 ? 0 : Math.round((Number(refunded) * net.amount) / total.amount);
  return createMoney(Math.max(0, net.amount - refundedNet), net.currency);
}
