import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createLead } from "@sharadox/lead-web-library/lead-create";
import { checkReferralCode } from "@sharadox/referral-web-library/referral-code-check";
import { createReferralCode } from "@sharadox/referral-web-library/referral-code-create";
import { createDiscount } from "@sharadox/work-web-library/discount-create";
import { deleteDiscount } from "@sharadox/work-web-library/discount-delete";
import { checkQuotationJob } from "@sharadox/work-web-library/quotation-job-check";
import { freezeQuotation } from "@sharadox/work-web-library/quotation-freeze";
import { readQuotationTerms } from "@sharadox/platform-web-library/quotation-terms-read";
import { sendQuotation } from "@sharadox/work-web-library/quotation-send";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { runMessageChange } from "@sharadox/platform-web-library/message-change-run";
import type { LeadDatabase } from "@sharadox/lead-web-library/lead-database/type";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { ReferralArrival } from "@sharadox/referral-web-library/referral/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";

type Database = Kysely<PlatformDatabase>;

/** The lead's message when a referrer asks for a code: an identifier the Leads screen words in its language. */
export const REFERRAL_CODE_REQUEST_MESSAGE = "referral-code-request";

const id = z.uuid();
const value = z.union([
  z.object({ basisPoints: z.number().int() }),
  z.object({ amount: z.object({ amount: z.number().int().nullable(), currency: z.string() }) }),
]);

const ARRIVAL_TABLES = {
  link: "job_referral_link",
  coupon: "job_referral_coupon",
  manual: "job_referral_manual",
} as const;

/** The job's referral, if it has one: its row, the code's id, how it arrived and the discount it gave. */
async function readJobReferral(database: Database, jobId: string) {
  return database
    .selectFrom("job_referral")
    .leftJoin("discount_referral", "discount_referral.job_referral_id", "job_referral.id")
    .leftJoin("job_referral_link", "job_referral_link.job_referral_id", "job_referral.id")
    .select(["job_referral.id", "discount_referral.discount_id", "job_referral_link.id as link_id"])
    .where("job_referral.job_id", "=", jobId)
    .executeTakeFirst();
}

/** Takes a job's referral away with the discount it gave. */
async function removeJobReferral(database: Database, referral: { id: string; discount_id: string | null }) {
  if (referral.discount_id !== null)
    await deleteDiscount(database as unknown as Kysely<WorkDatabase>, referral.discount_id);
  await database.deleteFrom("job_referral").where("id", "=", referral.id).execute();
}

/**
 * The quotation sent and still open (neither answered, withdrawn nor expired), which a new referral replaces with a
 * new version, so what the client accepts carries its discount.
 */
async function readOpenQuotation(database: Database, jobId: string) {
  const row = await database
    .selectFrom("quotation")
    .innerJoin("quotation_sent", "quotation_sent.quotation_id", "quotation.id")
    .select("quotation.id")
    .where("quotation.job_id", "=", jobId)
    .where((expression) =>
      expression.not(
        expression.or(
          (["quotation_withdrawn", "quotation_expired", "quotation_declined", "quotation_accepted"] as const).map(
            (table) =>
              expression.exists(
                expression.selectFrom(table).select("id").whereRef(`${table}.quotation_id`, "=", "quotation.id"),
              ),
          ),
        ),
      ),
    )
    .executeTakeFirst();
  return row?.id;
}

/** Freezes and sends a new version of the job's quotation, as `quotation-send` does (its PDF, email and reminders). */
async function sendNewVersion(database: Database, flow: PlatformFlow, jobId: string): Promise<string> {
  const work = database as unknown as Kysely<WorkDatabase>;
  // The job has an open quotation, so it exists: its terms are known, or refused.
  const termsVersionId = (await readQuotationTerms(flow.server, jobId, database))!;
  const { quotationId } = await freezeQuotation(
    work,
    {
      jobId,
      validityDays: flow.server.configuration.quotation.validityDays,
      termsVersionId,
    },
    flow.options.work,
  );
  await runMessageChange(database, flow, "quotation-send", { quotationId }, (inner) =>
    sendQuotation(inner as unknown as Kysely<WorkDatabase>, quotationId, flow.options.work),
  );
  return quotationId;
}

/** After a change of the job's referral: a new version of its open quotation, if one was sent. */
async function requote(database: Database, flow: PlatformFlow, jobId: string): Promise<string | null> {
  return (await readOpenQuotation(database, jobId)) === undefined ? null : sendNewVersion(database, flow, jobId);
}

/**
 * Sets a job's referral code before it is accepted: checked as it came (`checkReferralCode`: a typed coupon, a
 * remembered link, or set by staff, `manual`), recorded (`job_referral` with how it arrived), its discount added to
 * the job (none at zero), replacing the code before and its discount, except that a link never replaces a code
 * already there (`job-referral-taken`). A quotation sent and open is sent again as a new version.
 */
function setJobReferral(
  flow: PlatformFlow,
  database: Database,
  { jobId, code, arrival = "coupon" }: { jobId: string; code: string; arrival?: ReferralArrival },
) {
  return inTransaction(database, async (transaction) => {
    await checkQuotationJob(transaction as unknown as Kysely<WorkDatabase>, jobId);
    const job = await transaction
      .selectFrom("job")
      .select("client_party_id")
      .where("id", "=", jobId)
      .executeTakeFirstOrThrow();
    const before = await readJobReferral(transaction, jobId);
    if (before && arrival === "link") throw new WorkRefusal("job-referral-taken", { jobId });
    const found = await checkReferralCode(
      transaction as unknown as Kysely<ReferralDatabase>,
      { code, arrival, clientPartyId: job.client_party_id },
      flow.options.referral,
    );
    if (before) await removeJobReferral(transaction, before);
    const { id: jobReferralId } = await transaction
      .insertInto("job_referral")
      .values({ job_id: jobId, referral_code_id: found.id })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto(ARRIVAL_TABLES[arrival]).values({ job_referral_id: jobReferralId }).execute();
    const off = "basisPoints" in found.discount ? found.discount.basisPoints : found.discount.amount.amount;
    if (off > 0) {
      const discountId = await createDiscount(transaction as unknown as Kysely<WorkDatabase>, {
        jobId,
        description: found.code,
        ...("basisPoints" in found.discount ? { basisPoints: off } : { amount: off }),
      });
      await transaction
        .insertInto("discount_referral")
        .values({ discount_id: discountId, job_referral_id: jobReferralId })
        .execute();
    }
    return {
      referralCodeId: found.id,
      code: found.code,
      arrival,
      discount: found.discount,
      quotationId: await requote(transaction, flow, jobId),
    };
  });
}

/** Takes a job's referral code away before it is accepted (with its discount), sending an open quotation again. */
function deleteJobReferral(flow: PlatformFlow, database: Database, { jobId }: { jobId: string }) {
  return inTransaction(database, async (transaction) => {
    await checkQuotationJob(transaction as unknown as Kysely<WorkDatabase>, jobId);
    const before = await readJobReferral(transaction, jobId);
    if (!before) throw new WorkRefusal("job-referral-missing", { jobId });
    await removeJobReferral(transaction, before);
    return { quotationId: await requote(transaction, flow, jobId) };
  });
}

/**
 * A referrer's "Ask for a Code": a code at once when the company allows it (`referral.selfService`, with the
 * company's starting values), else a lead for staff (`source: "referral"`, its message `referral-code-request`).
 */
async function requestReferralCode(
  flow: PlatformFlow,
  database: Database,
  { referrerPartyId }: { referrerPartyId?: string },
) {
  const party =
    referrerPartyId === undefined
      ? undefined
      : await database.selectFrom("party").select("name").where("id", "=", referrerPartyId).executeTakeFirst();
  if (!party) throw new WorkRefusal("party-missing");
  if (flow.server.configuration.referral.selfService) {
    const code = await createReferralCode(
      database as unknown as Kysely<ReferralDatabase>,
      { referrerPartyId: referrerPartyId!, name: party.name },
      flow.options.referral,
    );
    return { referralCodeId: code.id, code: code.code, leadId: null };
  }
  const lead = await createLead(database as unknown as Kysely<LeadDatabase>, {
    source: "referral",
    messageText: REFERRAL_CODE_REQUEST_MESSAGE,
    partyId: referrerPartyId!,
  });
  return { referralCodeId: null, code: null, leadId: lead.id };
}

/**
 * The platform's referral operations on jobs and referrers: `job-referral-set` (a code on a job before it is
 * accepted: a client's typed coupon or remembered link on their own job, or staff's, recorded as set by hand; its
 * discount added, an open quotation sent again as a new version), `job-referral-delete` (taking it away before
 * acceptance) and `referral-code-request` (a referrer's Ask for a Code: a code at once with `referral.selfService`,
 * else a lead for staff). Each is `{ name, way, description, input, output, run }`, for the registry, built on the
 * platform's flow (its options and the messages a new quotation version sends).
 *
 * @example
 * const operations = createJobReferralOperations(flow);
 * await operations["job-referral-set"].run(database, { jobId, code: "ANA2027", arrival: "coupon" });
 */
export function createJobReferralOperations(flow: PlatformFlow) {
  return {
    "job-referral-set": {
      name: "job-referral-set",
      way: "write" as const,
      description:
        "Sets a job's referral code before the job is accepted: as typed (`coupon`), from a remembered link (`link`, which never replaces a code already there), or by staff (a coupon the client gave them when said as `coupon`, otherwise recorded as set by hand, `manual`). Checked (disabled, expired, used up, the client's own, a way the code doesn't allow), replacing the code before and its discount; the code's discount becomes one of the job's discounts (none at zero). A quotation sent and still open is sent again as a new version (`quotationId`).",
      input: z.object({
        jobId: id,
        code: z.string().min(1).max(40),
        arrival: z.enum(["link", "coupon", "manual"]).optional(),
      }),
      output: z.object({
        referralCodeId: id,
        code: z.string(),
        arrival: z.enum(["link", "coupon", "manual"]),
        discount: value,
        quotationId: id.nullable(),
      }),
      run: (database: Database, input: { jobId: string; code: string; arrival?: ReferralArrival }) =>
        setJobReferral(flow, database, input),
    },
    "job-referral-delete": {
      name: "job-referral-delete",
      way: "write" as const,
      description:
        "Takes a job's referral code away before the job is accepted, with the discount it gave; a quotation sent and still open is sent again as a new version (`quotationId`).",
      input: z.object({ jobId: id }),
      output: z.object({ quotationId: id.nullable() }),
      run: (database: Database, input: { jobId: string }) => deleteJobReferral(flow, database, input),
    },
    "referral-code-request": {
      name: "referral-code-request",
      way: "create" as const,
      description:
        "A referrer asks for a code (Ask for a Code): made at once with the company's starting values when it allows self-service (`referralCodeId`, `code`), else a lead for staff to answer (`leadId`).",
      input: z.object({ referrerPartyId: id.optional() }),
      output: z.object({ referralCodeId: id.nullable(), code: z.string().nullable(), leadId: id.nullable() }),
      run: (database: Database, input: { referrerPartyId?: string }) => requestReferralCode(flow, database, input),
    },
  };
}
