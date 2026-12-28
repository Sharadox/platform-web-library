import type { Kysely } from "kysely";
import { calculateJobTotals } from "@sharadox/work-web-library/job-total-calculate";
import { createCommission } from "@sharadox/referral-web-library/commission-create";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Makes a referred job's commission (pending until earned) when its quotation is accepted: the job's code
 * (`job_referral`) earning on the job's total after every discount, without tax, linked by `job_commission`. A job
 * without a referral, with its commission already, or whose code earns nothing gets none. Answers the commission's id.
 *
 * @example
 * const commissionId = await createJobCommission(transaction, jobId, flow); // null when not referred
 */
export async function createJobCommission(
  database: Kysely<PlatformDatabase>,
  jobId: string,
  { options }: Pick<PlatformFlow, "options">,
): Promise<string | null> {
  const referral = await database
    .selectFrom("job_referral")
    .leftJoin("job_commission", "job_commission.job_id", "job_referral.job_id")
    .select(["job_referral.referral_code_id", "job_commission.commission_id"])
    .where("job_referral.job_id", "=", jobId)
    .executeTakeFirst();
  if (!referral) return null;
  if (referral.commission_id) return referral.commission_id;
  const { net } = await calculateJobTotals(database as unknown as Kysely<WorkDatabase>, jobId, options.work);
  const commission = await createCommission(
    database as unknown as Kysely<ReferralDatabase>,
    { referralCodeId: referral.referral_code_id, baseAmount: net },
    options.referral,
  );
  if (!commission) return null;
  await database.insertInto("job_commission").values({ job_id: jobId, commission_id: commission.id }).execute();
  return commission.id;
}
