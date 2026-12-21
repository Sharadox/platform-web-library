import { sql, type Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** The things whose Parties `readOwnerParties` finds. */
export type OwnedThing =
  | "job"
  | "quotation"
  | "approval"
  | "change-order"
  | "payment-request"
  | "payment"
  | "invoice"
  | "referral-code"
  | "referral-code-text"
  | "commission"
  | "commission-payout"
  | "appointment";

type Database = Kysely<PlatformDatabase>;

const clientsOfJobs = async (database: Database, jobIds: readonly string[]) =>
  jobIds.length === 0
    ? []
    : (await database.selectFrom("job").select("client_party_id").where("id", "in", jobIds).execute()).map(
        (job) => job.client_party_id,
      );

const jobOf = (table: "quotation" | "approval" | "change_order") => async (database: Database, id: string) =>
  clientsOfJobs(
    database,
    (await database.selectFrom(table).select("job_id").where("id", "=", id).execute()).map((row) => row.job_id),
  );

const column =
  <Table extends "payment_request" | "payment" | "invoice" | "referral_code" | "commission_payout">(
    table: Table,
    owner: "payer_party_id" | "customer_party_id" | "referrer_party_id",
  ) =>
  async (database: Database, id: string) => {
    const rows = await database
      .selectFrom(table as "payment_request")
      .select(sql<string>`${sql.ref(owner)}`.as("owner"))
      .where("id", "=", id)
      .execute();
    return rows.map((row) => row.owner);
  };

const READS: Record<OwnedThing, (database: Database, id: string) => Promise<string[]>> = {
  job: (database, id) => clientsOfJobs(database, [id]),
  quotation: jobOf("quotation"),
  approval: jobOf("approval"),
  "change-order": jobOf("change_order"),
  "payment-request": column("payment_request", "payer_party_id"),
  payment: column("payment", "payer_party_id"),
  invoice: column("invoice", "customer_party_id"),
  "referral-code": column("referral_code", "referrer_party_id"),
  "commission-payout": column("commission_payout", "referrer_party_id"),
  "referral-code-text": async (database, code) =>
    (
      await database
        .selectFrom("referral_code")
        .select("referrer_party_id")
        .where(sql<boolean>`lower(code) = lower(${code})`)
        .execute()
    ).map((row) => row.referrer_party_id),
  commission: async (database, id) =>
    (
      await database
        .selectFrom("commission")
        .innerJoin("referral_code", "referral_code.id", "commission.referral_code_id")
        .select("referral_code.referrer_party_id")
        .where("commission.id", "=", id)
        .execute()
    ).map((row) => row.referrer_party_id),
  appointment: async (database, id) => {
    const tasks = database.selectFrom("task_appointment").select("task_id").where("appointment_id", "=", id);
    const itemJobs = await database
      .selectFrom("task_item")
      .innerJoin("item", "item.id", "task_item.item_id")
      .select("item.job_id")
      .where("task_item.task_id", "in", tasks)
      .execute();
    const jobJobs = await database.selectFrom("task_job").select("job_id").where("task_id", "in", tasks).execute();
    return clientsOfJobs(database, [...new Set([...itemJobs, ...jobJobs].map((row) => row.job_id))]);
  },
};

/**
 * The Parties a thing belongs to: a job's client (and so its quotations', approvals' and change orders'), a payment
 * request's or payment's payer, an invoice's customer, a referral code's (by its id or its text, in any case),
 * commission's or payout's referrer, and an appointment's clients (the jobs of the tasks it is for). Empty when the
 * thing doesn't exist.
 *
 * @example
 * const owners = await readOwnerParties(database, "quotation", quotationId); // [clientPartyId]
 */
export function readOwnerParties(database: Database, thing: OwnedThing, id: string): Promise<string[]> {
  return READS[thing](database, id);
}
