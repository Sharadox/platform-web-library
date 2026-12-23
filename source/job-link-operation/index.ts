import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createInvoiceOperations } from "@sharadox/invoice-web-library/invoice-operation";
import { createPaymentOperations } from "@sharadox/payment-web-library/payment-operation";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { createReferralOperations } from "@sharadox/referral-web-library/referral-operation";
import { createScheduleOperations } from "@sharadox/schedule-web-library/schedule-operation";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";

type Database = Kysely<PlatformDatabase>;
const jobInput = z.object({ jobId: z.uuid() });
const money = z.object({ amount: z.number().int(), currency: z.string() });

/**
 * A payment request made by hand for a job: for its client, of `amount`, due by `dueDate`, a draft linked to the job
 * (`job_payment_request`), in one transaction (refused, nothing is made). Refusals: `job-missing`, and the payment
 * library's (`amount-invalid`, `date-invalid`).
 */
async function createJobPaymentRequest(
  database: Database,
  { jobId, amount, dueDate }: { jobId: string; amount: Money; dueDate: string },
  options: PlatformOptions,
) {
  return inTransaction(database, async (transaction) => {
    const job = await transaction
      .selectFrom("job")
      .select("client_party_id")
      .where("id", "=", jobId)
      .executeTakeFirst();
    if (!job) throw new WorkRefusal("job-missing", { jobId });
    const request = await createPaymentRequest(
      transaction as unknown as Kysely<PaymentDatabase>,
      { payerPartyId: job.client_party_id, amount, dueDate },
      options.payment,
    );
    await transaction
      .insertInto("job_payment_request")
      .values({ job_id: jobId, payment_request_id: request.id })
      .execute();
    return request;
  });
}

/** How a job's referral code arrived: a remembered link, a typed coupon, or set by staff. */
export const JOB_REFERRAL_ARRIVALS = ["link", "coupon", "manual"] as const;

/** A job's appointments, through its tasks' (`task_appointment`), each with the job's tasks it is for. */
async function listJobAppointments(database: Database, jobId: string) {
  const rows = await database
    .selectFrom("task_appointment")
    .leftJoin("task_job", "task_job.task_id", "task_appointment.task_id")
    .leftJoin("task_item", "task_item.task_id", "task_appointment.task_id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .select(["task_appointment.appointment_id", "task_appointment.task_id"])
    .where((where) => where.or([where("task_job.job_id", "=", jobId), where("item.job_id", "=", jobId)]))
    .orderBy("task_appointment.id")
    .execute();
  const byAppointment = new Map<string, string[]>();
  for (const row of rows)
    byAppointment.set(row.appointment_id, [...(byAppointment.get(row.appointment_id) ?? []), row.task_id]);
  return byAppointment;
}

/** A job's referral row, how it arrived and its commission, or undefined. */
async function readJobReferral(database: Database, jobId: string) {
  return database
    .selectFrom("job_referral")
    .leftJoin("job_referral_link", "job_referral_link.job_referral_id", "job_referral.id")
    .leftJoin("job_referral_coupon", "job_referral_coupon.job_referral_id", "job_referral.id")
    .leftJoin("job_commission", "job_commission.job_id", "job_referral.job_id")
    .select([
      "job_referral.referral_code_id",
      "job_referral_link.id as link",
      "job_referral_coupon.id as coupon",
      "job_commission.commission_id",
    ])
    .where("job_referral.job_id", "=", jobId)
    .executeTakeFirst();
}

/**
 * The platform's operations on one job's things the domain libraries keep apart and the platform links: its payment
 * requests (`job-payment-request-list`, from `job_payment_request`, each with its schedule step's moment; and
 * `job-payment-request-create`, one requested by hand for the job's client), its
 * invoices (`job-invoice-list`, `job_invoice`), its appointments (`job-appointment-list`, through its tasks'
 * `task_appointment`) and its referral (`job-referral-read`: the code, how it arrived and the commission it earns).
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry,
 * built with the platform's options; lists answer every row (a job has few), the registry pages them.
 *
 * @example
 * const operations = createJobLinkOperations(options);
 * const requests = await operations["job-payment-request-list"].run(database, { jobId });
 */
export function createJobLinkOperations(options: PlatformOptions) {
  const payment = createPaymentOperations(options.payment);
  const invoice = createInvoiceOperations(options.invoice);
  const schedule = createScheduleOperations(options.schedule);
  const referral = createReferralOperations(options.referral);
  return {
    "job-payment-request-list": {
      name: "job-payment-request-list",
      way: "read" as const,
      description:
        "Lists one job's payment requests in the order they were made, each with its state and amounts and the moment of its payment schedule step (acceptance, before-delivery, on-delivery; null for a request made by hand).",
      input: jobInput,
      output: z.array(
        z.object({
          request: payment["payment-request-read"].output,
          moment: z.enum(["acceptance", "before-delivery", "on-delivery"]).nullable(),
        }),
      ),
      run: (database: Database, { jobId }: { jobId: string }) =>
        listJobPaymentRequests(database, jobId, options.payment),
    },
    "job-payment-request-create": {
      name: "job-payment-request-create",
      way: "create" as const,
      description:
        "Requests a payment for one job by hand (an extra payment, or one the schedule didn't make): a draft payment request for the job's client, of a fixed amount (whole cents), due by a date, listed with the job's requests; send it with payment-request-send.",
      input: jobInput.extend({ amount: money, dueDate: z.iso.date() }),
      output: payment["payment-request-read"].output,
      run: (database: Database, input: { jobId: string; amount: Money; dueDate: string }) =>
        createJobPaymentRequest(database, input, options),
    },
    "job-invoice-list": {
      name: "job-invoice-list",
      way: "read" as const,
      description:
        "Lists one job's invoicing documents (invoices, invoice-receipts, receipts and credit notes made for it), oldest first, each with its state, number, totals and lines.",
      input: jobInput,
      output: z.array(invoice["invoice-read"].output),
      run: async (database: Database, { jobId }: { jobId: string }) => {
        const links = await database
          .selectFrom("job_invoice")
          .select("invoice_id")
          .where("job_id", "=", jobId)
          .orderBy("id")
          .execute();
        const read = invoice["invoice-read"].run as (
          database: Database,
          input: { invoiceId: string },
        ) => Promise<unknown>;
        return Promise.all(links.map(({ invoice_id }) => read(database, { invoiceId: invoice_id })));
      },
    },
    "job-appointment-list": {
      name: "job-appointment-list",
      way: "read" as const,
      description:
        "Lists one job's appointments (its visit tasks' measuring, collection, delivery or installation visits), in the order they were booked, each with its state, time and slots and the job's tasks it is for.",
      input: jobInput,
      output: z.array(z.object({ taskIds: z.array(z.uuid()), appointment: schedule["appointment-read"].output })),
      run: async (database: Database, { jobId }: { jobId: string }) => {
        const read = schedule["appointment-read"].run as (
          database: Database,
          input: { appointmentId: string },
        ) => Promise<unknown>;
        return Promise.all(
          [...(await listJobAppointments(database, jobId))].map(async ([appointmentId, taskIds]) => ({
            taskIds,
            appointment: await read(database, { appointmentId }),
          })),
        );
      },
    },
    "job-referral-code-read": {
      name: "job-referral-code-read",
      way: "read" as const,
      description:
        "Reads the referral code applied to one job and the discount it gives (null when none is): what the job's client sees beside the quotation, never whose code it is or what it earns.",
      input: jobInput,
      output: z.object({ code: z.string(), discount: referral["referral-code-read"].output.shape.discount }).nullable(),
      run: async (database: Database, { jobId }: { jobId: string }) => {
        const found = await readJobReferral(database, jobId);
        if (!found) return null;
        const readCode = referral["referral-code-read"].run as (
          database: Database,
          input: { referralCodeId: string },
        ) => Promise<{ code: string; discount: unknown }>;
        const { code, discount } = await readCode(database, { referralCodeId: found.referral_code_id });
        return { code, discount };
      },
    },
    "job-referral-read": {
      name: "job-referral-read",
      way: "read" as const,
      description:
        "Reads the referral code that referred one job (null when none did): the code, how it arrived (a remembered link, a typed coupon, or set by staff) and the commission it earns the referrer (null before one is made).",
      input: jobInput,
      output: z
        .object({
          referralCodeId: z.uuid(),
          arrived: z.enum(JOB_REFERRAL_ARRIVALS),
          code: referral["referral-code-read"].output,
          commission: referral["commission-read"].output.nullable(),
        })
        .nullable(),
      run: async (database: Database, { jobId }: { jobId: string }) => {
        const found = await readJobReferral(database, jobId);
        if (!found) return null;
        const readCode = referral["referral-code-read"].run as (
          database: Database,
          input: { referralCodeId: string },
        ) => Promise<unknown>;
        const readCommission = referral["commission-read"].run as (
          database: Database,
          input: { commissionId: string },
        ) => Promise<unknown>;
        return {
          referralCodeId: found.referral_code_id,
          arrived: found.link ? "link" : found.coupon ? "coupon" : "manual",
          code: await readCode(database, { referralCodeId: found.referral_code_id }),
          commission: found.commission_id
            ? await readCommission(database, { commissionId: found.commission_id })
            : null,
        };
      },
    },
  };
}
