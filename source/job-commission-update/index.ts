import type { Kysely } from "kysely";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import { isWorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { readCommission } from "@sharadox/referral-web-library/commission-read";
import { updateCommission } from "@sharadox/referral-web-library/commission-update";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Recomputes a referred job's pending commission on the job's total now (a change order moved it), after every
 * discount and without tax. An earned, paid or canceled commission stays as it is, a job without one (not referred,
 * or a code earning nothing) has nothing to do, and while an active item has no price (no total) it waits for the next
 * change. Answers whether it recomputed.
 *
 * @example
 * await updateJobCommission(transaction, jobId, flow);
 */
export async function updateJobCommission(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  { options }: Pick<PlatformFlow, "options">,
): Promise<boolean> {
  const link = await database
    .selectFrom("job_commission")
    .select("commission_id")
    .where("job_id", "=", jobId)
    .executeTakeFirst();
  if (!link) return false;
  const referral = database as unknown as Kysely<ReferralDatabase>;
  const commission = await readCommission(referral, { commissionId: link.commission_id }, options.referral);
  if (commission.state !== "pending") return false;
  let net;
  try {
    ({ net } = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work));
  } catch (error) {
    if (isWorkRefusal(error) && error.reason === "item-unpriced") return false;
    throw error;
  }
  await updateCommission(referral, { commissionId: commission.id, baseAmount: net }, options.referral);
  return true;
}
