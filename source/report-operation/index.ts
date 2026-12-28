import { sql, type Kysely, type RawBuilder } from "kysely";
import { z } from "zod";
import type { FieldKeyring } from "@sharadox/field-encryption-web-library/field-keyring/type";
import { addMoney } from "@sharadox/money-web-library/money-add";
import { writeDecimal } from "@sharadox/money-web-library/decimal-write";
import { multiplyMoney } from "@sharadox/money-web-library/money-multiply";
import { subtractMoney } from "@sharadox/money-web-library/money-subtract";
import { createMoney } from "@sharadox/money-web-library/money";
import { listInvoices } from "@sharadox/invoice-web-library/invoice-list";
import { INVOICE_WORDS } from "@sharadox/invoice-web-library/invoice-words";
import { methodWords } from "@sharadox/payment-web-library/payment-words";
import { createPaymentOperations } from "@sharadox/payment-web-library/payment-operation";
import { createWorkOperations } from "@sharadox/work-web-library/work-operation-create";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { authorOf, readAuthors } from "@sharadox/platform-web-library/author-read";
import { writeCsv } from "@sharadox/platform-web-library/csv-write";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { paymentReference } from "@sharadox/platform-web-library/payment-reference";
import { REPORT_WORDS } from "@sharadox/platform-web-library/report-words";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { Payment } from "@sharadox/payment-web-library/payment/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

type Database = Kysely<PlatformDatabase>;
const id = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.object({ amount: z.number().int(), currency: z.string() });
const locale = z.enum(["en", "pt"]).optional();
const file = z.object({ fileName: z.string(), contentType: z.literal("text/csv; charset=utf-8"), text: z.string() });
const CSV = "text/csv; charset=utf-8" as const;

/** The most history entries one read answers. */
export const JOB_HISTORY_MAXIMUM = 500;

/** One thing that happened to a job, from the row it left: what, on which thing, when and by whom (null: the system). */
const historyEntry = z.object({
  event: z.string(),
  subjectId: id,
  at: z.date(),
  by: id.nullable(),
  byName: z.string().nullable(),
});

/**
 * The rows a job's changes leave, each named by its event (past tense): the job's own, its items, quotations,
 * approvals, change orders, tasks, time, payment requests, payments, refunds, invoices and appointments.
 */
function historySources(jobId: string) {
  const mark = (event: string, table: string, column: string, among: RawBuilder<unknown>) =>
    sql`select ${event}::text as event, ${sql.ref(`${table}.${column}`)} as subject_id, ${sql.ref(`${table}.created_at`)} as at, ${sql.ref(`${table}.created_by`)} as by
        from ${sql.table(table)} where ${sql.ref(`${table}.${column}`)} in (${among})`;
  const own = (event: string, table: string, among: RawBuilder<unknown>) =>
    sql`select ${event}::text, id, created_at, created_by from ${sql.table(table)} where id in (${among})`;
  const tasks = sql`select task_id from job_task`;
  const quotations = sql`select id from quotation where job_id = (select id from this_job)`;
  const approvals = sql`select id from approval where job_id = (select id from this_job)`;
  const changeOrders = sql`select id from change_order where job_id = (select id from this_job)`;
  const requests = sql`select payment_request_id from job_payment_request where job_id = (select id from this_job)`;
  const payments = sql`select payment_id from payment_allocation where payment_request_id in (${requests})`;
  const invoices = sql`select invoice_id from job_invoice where job_id = (select id from this_job)`;
  const appointments = sql`select appointment_id from task_appointment where task_id in (${tasks})`;
  const thisJob = sql`select id from this_job`;
  const sources = [
    own("job-created", "job", thisJob),
    mark("job-note-added", "job_note", "job_id", thisJob),
    mark("job-delivered", "job_delivered", "job_id", thisJob),
    mark("job-closed", "job_closed", "job_id", thisJob),
    mark("job-canceled", "job_canceled", "job_id", thisJob),
    sql`select 'item-created'::text, id, created_at, created_by from item where job_id = (select id from this_job)`,
    mark(
      "item-canceled",
      "item_canceled",
      "item_id",
      sql`select id from item where job_id = (select id from this_job)`,
    ),
    own("quotation-created", "quotation", quotations),
    ...["sent", "viewed", "accepted", "declined", "withdrawn", "expired"].map((state) =>
      mark(`quotation-${state}`, `quotation_${state}`, "quotation_id", quotations),
    ),
    own("approval-created", "approval", approvals),
    ...["sent", "approved", "rejected", "withdrawn"].map((state) =>
      mark(`approval-${state}`, `approval_${state}`, "approval_id", approvals),
    ),
    own("change-order-created", "change_order", changeOrders),
    mark("change-order-applied", "change_order_applied", "change_order_id", changeOrders),
    own("task-created", "task", tasks),
    ...[
      ["started", "task_started"],
      ["finished", "task_finished"],
      ["held", "task_hold"],
      ["reopened", "task_reopened"],
      ["canceled", "task_canceled"],
    ].map(([event, table]) => mark(`task-${event}`, table!, "task_id", tasks)),
    sql`select 'time-entry-created'::text, id, created_at, created_by from time_entry where task_id in (${tasks})`,
    own("payment-request-created", "payment_request", requests),
    mark("payment-request-sent", "payment_request_sent", "payment_request_id", requests),
    mark("payment-request-canceled", "payment_request_canceled", "payment_request_id", requests),
    sql`select 'payment-received'::text, id, received_at, created_by from payment where id in (${payments})`,
    sql`select 'refund-created'::text, id, created_at, created_by from refund where payment_id in (${payments})`,
    own("invoice-created", "invoice", invoices),
    mark("invoice-sent", "invoice_sent", "invoice_id", invoices),
    mark("invoice-canceled", "invoice_canceled", "invoice_id", invoices),
    own("appointment-created", "appointment", appointments),
    ...["confirmed", "canceled", "done"].map((state) =>
      mark(`appointment-${state}`, `appointment_${state}`, "appointment_id", appointments),
    ),
  ];
  return sql`
    with this_job as (select id from job where id = ${jobId}),
    job_task as (
      select task_id from task_job where job_id = (select id from this_job)
      union select task_item.task_id from task_item join item on item.id = task_item.item_id
        where item.job_id = (select id from this_job)
    )
    ${sql.join(sources, sql` union all `)}`;
}

/** What a job's materials cost: each task material at its supplier order line's cost, else its cheapest supplier's. */
async function readMaterialCost(database: Database, jobId: string, currency: string) {
  const { rows } = await sql<{ quantity: string; unit_cost_amount: string | null }>`
    select task_material.quantity::text as quantity,
      coalesce(
        (select supplier_order_line.unit_cost_amount from task_material_line
          join supplier_order_line on supplier_order_line.id = task_material_line.supplier_order_line_id
          where task_material_line.task_material_id = task_material.id),
        (select min(stock_item_supplier.unit_cost_amount) from stock_item_supplier
          where stock_item_supplier.stock_item_id = task_material.stock_item_id)
      )::text as unit_cost_amount
    from task_material
    where task_material.task_id in (
      select task_id from task_job where job_id = ${jobId}
      union select task_item.task_id from task_item join item on item.id = task_item.item_id where item.job_id = ${jobId}
    )
    order by task_material.id`.execute(database);
  let cost = createMoney(0, currency);
  let uncostedLines = 0;
  for (const row of rows) {
    if (row.unit_cost_amount === null) uncostedLines += 1;
    else cost = addMoney(cost, multiplyMoney(createMoney(Number(row.unit_cost_amount), currency), row.quantity));
  }
  return { cost, uncostedLines };
}

/** A margin in basis points of the net, or null for a job with no net. */
const marginOf = (profit: Money, net: Money) =>
  net.amount === 0 ? null : Math.round((profit.amount * 10_000) / net.amount);

/** The company's language for an export, unless asked. */
const languageOf = (locales: readonly string[], asked: PlatformLocale | undefined): PlatformLocale =>
  asked ?? (locales.find((known) => known === "en" || known === "pt") as PlatformLocale | undefined) ?? "en";

/**
 * The platform's reports and exports, from the rows the libraries keep (`report:read`): a job's history
 * (`job-history-read`, newest first: every row its changes left, named by its event, with who did it), its profit
 * (`report-profit-read`: the net, without VAT, against labor at each entry's hourly cost and materials at their supplier
 * order line's or cheapest supplier's cost), and CSV files (`report-time-export`, `report-profit-export`,
 * `report-ledger-export`, `report-invoice-export`, in the language asked for, the company's first otherwise; cells that would run as formulas
 * stay text). Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations.
 *
 * @example
 * const operations = createReportOperations(options, configuration.company.locales, server.account.keyring);
 * const { profit } = await operations["report-profit-read"].run(database, { jobId });
 */
export function createReportOperations(options: PlatformOptions, locales: readonly string[], keyring: FieldKeyring) {
  const work = createWorkOperations(options.workOperations);
  const payment = createPaymentOperations(options.payment);
  const currency = options.payment.currency;
  const call = <Output>(operation: { run: unknown }, database: Database, input: object) =>
    (operation.run as (database: Database, input: object) => Promise<Output>)(database, input);
  const profitOf = async (database: Database, jobId: string) => {
    const job = await database.selectFrom("job").select(["number", "title"]).where("id", "=", jobId).executeTakeFirst();
    if (!job) throw new WorkRefusal("job-missing");
    const [totals, labor, materials] = await Promise.all([
      call<{ net: Money }>(work["job-total-read"], database, { jobId }),
      call<{ minutes: number; cost: Money; uncostedMinutes: number }>(work["job-labor-read"], database, { jobId }),
      readMaterialCost(database, jobId, currency),
    ]);
    const cost = addMoney(labor.cost, materials.cost);
    const profit = subtractMoney(totals.net, cost);
    return {
      jobId,
      number: job.number,
      title: job.title,
      net: totals.net,
      labor: { minutes: labor.minutes, cost: labor.cost, uncostedMinutes: labor.uncostedMinutes },
      materials,
      cost,
      profit,
      marginBasisPoints: marginOf(profit, totals.net),
    };
  };
  const profitOutput = z.object({
    jobId: id,
    number: z.string(),
    title: z.string(),
    net: money,
    labor: z.object({ minutes: z.number().int(), cost: money, uncostedMinutes: z.number().int() }),
    materials: z.object({ cost: money, uncostedLines: z.number().int() }),
    cost: money,
    profit: money,
    marginBasisPoints: z.number().int().nullable(),
  });
  const checkSpan = (from: string, to: string) => {
    if (from > to) throw new WorkRefusal("date-range-invalid");
  };
  return {
    "job-history-read": {
      name: "job-history-read",
      way: "read" as const,
      description: `Reads what happened to one job, newest first (at most \`limit\`, ${JOB_HISTORY_MAXIMUM} unless given): every row its changes left (the job created, noted, delivered, closed or canceled; items, quotations, approvals, change orders, tasks, time entries, payment requests, payments received, refunds, invoices and appointments as they were created, sent, answered, started, finished…), each with its event, the thing it is on, when, and the Application Account that did it with its name (\`byName\`: the staff member's, else the Account's; both null: the system). Something undone (a hold resumed) leaves no row.`,
      input: z.object({ jobId: id, limit: z.number().int().min(1).max(JOB_HISTORY_MAXIMUM).optional() }),
      output: z.array(historyEntry),
      run: async (database: Database, { jobId, limit = JOB_HISTORY_MAXIMUM }: { jobId: string; limit?: number }) => {
        const { rows } = await sql<{ event: string; subject_id: string; at: Date; by: string | null }>`
          select * from (${historySources(jobId)}) as history (event, subject_id, at, by)
          order by at desc, subject_id desc, event desc limit ${limit}`.execute(database);
        const authors = await readAuthors(
          database,
          keyring,
          rows.map((row) => row.by),
        );
        return rows.map((row) => ({
          event: row.event,
          subjectId: row.subject_id,
          at: new Date(row.at),
          by: row.by,
          byName: authorOf(authors, row.by),
        }));
      },
    },
    "report-profit-read": {
      name: "report-profit-read",
      way: "read" as const,
      description:
        "Reads one job's Profit: its net (without VAT, as its quotation would freeze it now) against its costs: labor (the minutes on its labor tasks at each staff member's hourly cost on the entry's day; minutes without one counted apart) and materials (its tasks' materials at their supplier order line's unit cost, else their cheapest supplier's; lines without a cost counted apart), the profit and the margin in basis points of the net (null without a net).",
      input: z.object({ jobId: id }),
      output: profitOutput,
      run: (database: Database, { jobId }: { jobId: string }) => profitOf(database, jobId),
    },
    "report-profit-export": {
      name: "report-profit-export",
      way: "read" as const,
      description:
        "Exports the Profit of up to 100 jobs as a CSV file (one row per job, in the order given: its number, title, net, labor, materials, cost, profit, margin in percent, uncosted minutes and material lines, currency), its headers in `locale`. Refused without `price:read`: the file holds prices.",
      input: z.object({ jobIds: z.array(id).min(1).max(100), locale }),
      output: file,
      run: async (database: Database, input: { jobIds: string[]; locale?: PlatformLocale }) => {
        const words = REPORT_WORDS.profit;
        const language = languageOf(locales, input.locale);
        const rows = [];
        for (const jobId of input.jobIds) rows.push(await profitOf(database, jobId));
        const text = writeCsv([
          [
            words.job,
            words.title,
            words.net,
            words.labor,
            words.materials,
            words.cost,
            words.profit,
            words.margin,
            words.uncostedMinutes,
            words.uncostedMaterials,
            words.currency,
          ].map((word) => say(word, language)),
          ...rows.map((row) => [
            row.number,
            row.title,
            writeDecimal(row.net),
            writeDecimal(row.labor.cost),
            writeDecimal(row.materials.cost),
            writeDecimal(row.cost),
            writeDecimal(row.profit),
            row.marginBasisPoints === null ? "" : (row.marginBasisPoints / 100).toFixed(2),
            String(row.labor.uncostedMinutes),
            String(row.materials.uncostedLines),
            row.net.currency,
          ]),
        ]);
        return { fileName: "profit.csv", contentType: CSV, text };
      },
    },
    "report-time-export": {
      name: "report-time-export",
      way: "read" as const,
      description:
        "Exports the Time per Person report of the days from and to (inclusive) as a CSV file: each staff member's minutes, labor minutes, cost (every minute), labor cost (the labor minutes, as Profit per Job counts them; each cost rounded once from minutes × hourly cost ÷ 60) and uncosted minutes, its headers in `locale`. Refused without `price:read`: the file holds prices.",
      input: z.object({ from: day, to: day, locale }),
      output: file,
      run: async (database: Database, input: { from: string; to: string; locale?: PlatformLocale }) => {
        const report = await call<{
          staffMembers: {
            staffMemberName: string;
            minutes: number;
            laborMinutes: number;
            cost: Money;
            laborCost: Money;
            uncostedMinutes: number;
          }[];
        }>(work["report-time-read"], database, { from: input.from, to: input.to });
        const words = REPORT_WORDS.time;
        const language = languageOf(locales, input.locale);
        const text = writeCsv([
          [
            words.staffMember,
            words.minutes,
            words.laborMinutes,
            words.cost,
            words.laborCost,
            words.uncostedMinutes,
            words.currency,
          ].map((word) => say(word, language)),
          ...report.staffMembers.map((member) => [
            member.staffMemberName,
            String(member.minutes),
            String(member.laborMinutes),
            writeDecimal(member.cost),
            writeDecimal(member.laborCost),
            String(member.uncostedMinutes),
            member.cost.currency,
          ]),
        ]);
        return { fileName: `time-${input.from}-${input.to}.csv`, contentType: CSV, text };
      },
    },
    "report-ledger-export": {
      name: "report-ledger-export",
      way: "read" as const,
      description:
        "Exports the payments received on the days from and to (inclusive, by the day they were received) as a CSV file, the earliest first: the day, the payer, the method, the amount, what refunds gave back, the reference and the currency, its headers in `locale` (as Finance's export). Refused without `price:read`: the file holds prices.",
      input: z.object({ from: day, to: day, locale }),
      output: file,
      run: async (database: Database, input: { from: string; to: string; locale?: PlatformLocale }) => {
        checkSpan(input.from, input.to);
        const language = languageOf(locales, input.locale);
        const found = await database
          .selectFrom("payment")
          .select("id")
          .where(sql<boolean>`received_at::date between ${input.from}::date and ${input.to}::date`)
          .orderBy("received_at")
          .orderBy("id")
          .execute();
        const payments: Payment[] = [];
        for (const { id: paymentId } of found)
          payments.push(await call<Payment>(payment["payment-read"], database, { paymentId }));
        const parties =
          payments.length === 0
            ? []
            : await database
                .selectFrom("party")
                .select(["id", "name"])
                .where("id", "in", [...new Set(payments.map((paid) => paid.payerPartyId))])
                .execute();
        const names = new Map(parties.map((party) => [party.id, party.name]));
        const words = FINANCE_WORDS.csv;
        const text = writeCsv([
          [words.day, words.payer, words.method, words.amount, words.refunded, words.reference, words.currency].map(
            (word) => say(word, language),
          ),
          ...payments.map((paid) => [
            paid.receivedAt.toISOString().slice(0, 10),
            names.get(paid.payerPartyId)!,
            methodWords(paid.method, language),
            writeDecimal(paid.amount),
            writeDecimal(paid.refunded),
            paymentReference(paid.source),
            paid.amount.currency,
          ]),
        ]);
        return { fileName: `payments-${input.from}-${input.to}.csv`, contentType: CSV, text };
      },
    },
    "report-invoice-export": {
      name: "report-invoice-export",
      way: "read" as const,
      description:
        "Exports the documents (invoices, invoice-receipts, receipts and credit notes, drafts and canceled ones too) dated on the days from and to (inclusive) as a CSV file, the newest first: the number, the ATCUD, the type, the state, the date, the client, the total, the VAT and the currency, its headers and words in `locale` (as Finance's Download Documents). Refused without `price:read`: the file holds prices.",
      input: z.object({ from: day, to: day, locale }),
      output: file,
      run: async (database: Database, input: { from: string; to: string; locale?: PlatformLocale }) => {
        checkSpan(input.from, input.to);
        const language = languageOf(locales, input.locale);
        const invoices: InvoiceSummary[] = [];
        let cursor: string | null = null;
        do {
          const page = await listInvoices(database, { from: input.from, to: input.to, cursor, limit: 100 }, currency);
          invoices.push(...page.items);
          cursor = page.nextCursor;
        } while (cursor !== null);
        const parties =
          invoices.length === 0
            ? []
            : await database
                .selectFrom("party")
                .select(["id", "name"])
                .where("id", "in", [...new Set(invoices.map((invoice) => invoice.customerPartyId))])
                .execute();
        const names = new Map(parties.map((party) => [party.id, party.name]));
        const words = FINANCE_WORDS.csv;
        const text = writeCsv([
          [
            words.number,
            words.atcud,
            words.kind,
            words.state,
            words.day,
            words.customer,
            words.total,
            words.tax,
            words.currency,
          ].map((word) => say(word, language)),
          ...invoices.map((invoice) => [
            invoice.number ?? "",
            invoice.atcud ?? "",
            INVOICE_WORDS.kind[invoice.kind][language],
            INVOICE_WORDS.state[invoice.state][language],
            invoice.issuedOn,
            names.get(invoice.customerPartyId)!,
            writeDecimal(invoice.total),
            writeDecimal(invoice.tax),
            invoice.total.currency,
          ]),
        ]);
        return { fileName: `documents-${input.from}-${input.to}.csv`, contentType: CSV, text };
      },
    },
  };
}
