import { sql, type Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { listTermsVersions } from "@sharadox/work-web-library/terms-version-list";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { readPaymentScheduleSteps } from "@sharadox/platform-web-library/payment-schedule-step-read";
import { writePaymentSchedule } from "@sharadox/platform-web-library/payment-schedule-write";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

const key = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const step = z.object({
  key,
  basisPoints: z.number().int().min(1).max(10_000),
  when: z.enum(["acceptance", "before-delivery", "on-delivery"]),
  gate: z.enum(["start", "delivery"]).optional(),
});
const storedStep = step.extend({ stepId: z.uuid() });
const termsVersion = z.object({
  id: z.uuid(),
  identifier: z.string(),
  localeIdentifier: z.string(),
  sha256: z.string(),
  fileId: z.uuid(),
  createdAt: z.date(),
});

/** Refuses a schedule whose shares don't add up to 100%, that repeats a key, or that gates the same thing twice. */
function checkSchedule(steps: readonly PaymentScheduleStep[]): void {
  const basisPoints = steps.reduce((total, step) => total + step.basisPoints, 0);
  if (basisPoints !== 10_000) throw new WorkRefusal("payment-schedule-share", { basisPoints });
  const keys = new Set<string>();
  const gates = new Set<string>();
  for (const step of steps) {
    const lower = step.key.toLowerCase();
    if (keys.has(lower)) throw new WorkRefusal("payment-schedule-key-repeated", { key: lower });
    keys.add(lower);
    if (step.gate === undefined) continue;
    if (gates.has(step.gate)) throw new WorkRefusal("payment-schedule-gate-repeated", { gate: step.gate });
    gates.add(step.gate);
  }
}

/**
 * Replaces the payment schedule as staff set it, all at once: the steps in order (by key: a step kept keeps its row,
 * so requests made from it stay linked), each marked edited (`configuration_edited`) so preparing again never
 * overwrites them; a step left out is deleted unless a request used it (then retired).
 */
function updateSchedule(database: Kysely<PlatformDatabase>, steps: PaymentScheduleStep[]) {
  checkSchedule(steps);
  return inTransaction(database, async (transaction) => {
    await transaction.deleteFrom("configuration_edited").where("table_name", "=", "payment_schedule_step").execute();
    await writePaymentSchedule(transaction, steps);
    const rows = await transaction.selectFrom("payment_schedule_step").select(["id", "key"]).execute();
    const declared = new Set(steps.map((step) => step.key.toLowerCase()));
    const edited = rows.filter((row) => declared.has(row.key.toLowerCase()));
    await transaction
      .insertInto("configuration_edited")
      .values(edited.map((row) => ({ table_name: "payment_schedule_step", row_id: row.id })))
      .execute();
    return null;
  });
}

/** The tables and columns that name a tax rate (a foreign key to `tax_rate`: item types, items' prices…). */
async function readTaxRateUses(database: Kysely<PlatformDatabase>) {
  const { rows } = await sql<{ table: string; column: string }>`
    select source.relname as table, attribute.attname as column
    from pg_constraint constraint_row
    join pg_class source on source.oid = constraint_row.conrelid
    join pg_attribute attribute on attribute.attrelid = constraint_row.conrelid and attribute.attnum = any(constraint_row.conkey)
    where constraint_row.contype = 'f' and constraint_row.confrelid = to_regclass('tax_rate')
    order by 1, 2`.execute(database);
  return rows;
}

/**
 * Deletes a tax rate by its identifier (without regard to case), with what marked it edited or retired; refused
 * (`tax-rate-unknown`) when there is none, and (`tax-rate-in-use`) while it is the company's default or any row names
 * it (an item type, an item's price, and through them every quotation and document line).
 */
function deleteTaxRate(database: Kysely<PlatformDatabase>, defaultTaxRate: string, identifier: string) {
  return inTransaction(database, async (transaction) => {
    const rate = await transaction
      .selectFrom("tax_rate")
      .select(["id", "identifier"])
      .where(sql<string>`lower(identifier)`, "=", identifier.toLowerCase())
      .executeTakeFirst();
    if (rate === undefined) throw new WorkRefusal("tax-rate-unknown", { identifier });
    const refusal = new WorkRefusal("tax-rate-in-use", { identifier: rate.identifier });
    if (rate.identifier.toLowerCase() === defaultTaxRate.toLowerCase()) throw refusal;
    for (const use of await readTaxRateUses(transaction)) {
      const { rows } =
        await sql`select 1 from ${sql.table(use.table)} where ${sql.ref(use.column)} = ${rate.id} limit 1`.execute(
          transaction,
        );
      if (rows.length > 0) throw refusal;
    }
    for (const table of ["configuration_edited", "configuration_retired"] as const)
      await transaction.deleteFrom(table).where("table_name", "=", "tax_rate").where("row_id", "=", rate.id).execute();
    await transaction.deleteFrom("tax_rate").where("id", "=", rate.id).execute();
    return null;
  });
}

/**
 * The platform's own configuration operations beside the work's (`configuration-read`, `configuration-update`):
 * `payment-schedule-read` (the steps in order, each with its row's id; `configuration:read`),
 * `payment-schedule-update` (replaces them, adding up to 100%, each key and gate once; `configuration:write`, which
 * asks for a fresh Authentication; kept by later preparing), `tax-rate-delete` (a rate nothing uses, never the
 * default; `configuration:write`, fresh) and `terms-version-list` (every recorded terms version,
 * oldest first, or one language's, with its PDF's file and SHA-256; `configuration:read`). Each is
 * `{ name, way, description, input, output, run }`, for the registry.
 *
 * @example
 * const operations = createConfigurationOperations(server);
 * await operations["payment-schedule-read"].run(database);
 */
export function createConfigurationOperations(server: Pick<PlatformServer, "configuration">) {
  return {
    "tax-rate-delete": {
      name: "tax-rate-delete",
      way: "write" as const,
      description:
        "Deletes a tax rate by its identifier. Refused (`tax-rate-in-use`) while it is the company's default or anything names it (an item type, an item's price, and so every quotation and document line made from them); refused (`tax-rate-unknown`) when there is no such rate. A rate the company's configuration in code still declares comes back the next time the platform is prepared.",
      input: z.object({ identifier: key }),
      output: z.null(),
      run: (database: Kysely<PlatformDatabase>, { identifier }: { identifier: string }) =>
        deleteTaxRate(database, server.configuration.company.defaultTaxRate, identifier),
    },
    "payment-schedule-read": {
      name: "payment-schedule-read",
      way: "read" as const,
      description:
        "Reads the payment schedule, in order: each step's key, share in basis points (5000 is 50%), when it is asked (acceptance, before-delivery, on-delivery), what its payment unblocks (start, delivery) and its row's id.",
      input: z.object({}),
      output: z.object({ items: z.array(storedStep) }),
      run: async (database: Kysely<PlatformDatabase>) => ({
        items: await readPaymentScheduleSteps(database, server.configuration),
      }),
    },
    "payment-schedule-update": {
      name: "payment-schedule-update",
      way: "write" as const,
      description:
        "Replaces the payment schedule for the quotations accepted from now on: the steps in order, their shares adding up to 10000 basis points, each key once and each gate at most once. A step whose key stays keeps its row; one left out is deleted, or retired when a request used it. The company's configuration no longer overwrites it.",
      input: z.object({ steps: z.array(step).min(1).max(20) }),
      output: z.null(),
      run: (database: Kysely<PlatformDatabase>, { steps }: { steps: PaymentScheduleStep[] }) =>
        updateSchedule(database, steps),
    },
    "terms-version-list": {
      name: "terms-version-list",
      way: "read" as const,
      description:
        "Lists the terms versions recorded (each language's PDF, as quotations carry them), oldest first, or only those of one language (`localeIdentifier`): its version, language, the PDF's file id and SHA-256, and when it was recorded.",
      input: z.object({ localeIdentifier: z.string().min(2).max(35).optional() }),
      output: z.object({ items: z.array(termsVersion) }),
      run: async (database: Kysely<PlatformDatabase>, input: { localeIdentifier?: string }) => ({
        items: await listTermsVersions(database, input),
      }),
    },
  };
}
