import type { Kysely } from "kysely";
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

/**
 * The platform's own configuration operations beside the work's (`configuration-read`, `configuration-update`):
 * `payment-schedule-read` (the steps in order, each with its row's id; `configuration:read`),
 * `payment-schedule-update` (replaces them, adding up to 100%, each key and gate once; `configuration:write`, which
 * asks for a fresh Authentication; kept by later preparing) and `terms-version-list` (every recorded terms version,
 * oldest first, or one language's, with its PDF's file and SHA-256; `configuration:read`). Each is
 * `{ name, way, description, input, output, run }`, for the registry.
 *
 * @example
 * const operations = createConfigurationOperations(server);
 * await operations["payment-schedule-read"].run(database);
 */
export function createConfigurationOperations(server: Pick<PlatformServer, "configuration">) {
  return {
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
