import { sql, type Kysely } from "kysely";
import { z } from "zod";
import { readAccountStaffMember } from "@sharadox/work-web-library/account-staff-member-read";
import { createScheduleOperations } from "@sharadox/schedule-web-library/schedule-operation";
import { readAppointment } from "@sharadox/schedule-web-library/appointment-read";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

type Database = Kysely<PlatformDatabase>;

const id = z.uuid();
/** An instant as ISO text with its offset, read as a `Date`. */
const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/** A staff member's work types' identifiers, alphabetically. */
async function readWorkTypeIdentifiers(database: Database, staffMemberId: string) {
  const rows = await database
    .selectFrom("work_type_staff_member")
    .innerJoin("work_type", "work_type.id", "work_type_staff_member.work_type_id")
    .select("work_type.identifier")
    .where("work_type_staff_member.staff_member_id", "=", staffMemberId)
    .orderBy("work_type.identifier")
    .execute();
  return rows.map((row) => row.identifier);
}

/** The staff member an Account is linked to, with their work types' identifiers, or null. */
async function readOwnStaffMember(database: Database, accountId: string | null) {
  const member = accountId && (await readAccountStaffMember(database, accountId));
  return { staffMember: member ? { ...member, workTypes: await readWorkTypeIdentifiers(database, member.id) } : null };
}

/** The visits booked for a client's jobs' tasks (every client's without one), by start, within a time when given. */
async function listClientVisits(
  database: Database,
  { clientPartyId, from, to }: { clientPartyId?: string; from?: Date; to?: Date },
) {
  let query = database
    .selectFrom("task_appointment as link")
    .innerJoin("appointment", "appointment.id", "link.appointment_id")
    .leftJoin("task_item", "task_item.task_id", "link.task_id")
    .leftJoin("item", "item.id", "task_item.item_id")
    .leftJoin("task_job", "task_job.task_id", "link.task_id")
    .innerJoin("job", (join) => join.on(sql<boolean>`job.id = coalesce(item.job_id, task_job.job_id)`))
    .select(["link.task_id", "link.appointment_id", "job.id as job_id"])
    .orderBy("appointment.starts_at")
    .orderBy("link.id");
  if (clientPartyId !== undefined) query = query.where("job.client_party_id", "=", clientPartyId);
  if (from !== undefined) query = query.where("appointment.starts_at", ">=", from);
  if (to !== undefined) query = query.where("appointment.starts_at", "<", to);
  const rows = await query.execute();
  return Promise.all(
    rows.map(async (row) => ({
      taskId: row.task_id,
      jobId: row.job_id,
      appointment: (await readAppointment(database, row.appointment_id))!,
    })),
  );
}

/**
 * The platform's own operations about who calls and what their screens name:
 * - `staff-own-read`: the caller's own staff member (from the trusted context, never the input), with their work
 *   types, or null: what Start Timer and the feed's "Your Work Types" need;
 * - `task-type-list`: every task type with its words in a locale (`platform.task_type.<identifier>`, the company's
 *   first language unless told), for the screens that name tasks (a client's job, the feed);
 * - `appointment-client-list`: the visits booked for a client's jobs' tasks (`task_appointment`), by start, within a
 *   time when given: a client's own (`own-work`, narrowed to their Party), or any client's for staff.
 *
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createCallerOperations(options, server);
 * await operations["staff-own-read"].run(database, {}, context); // { staffMember: { id, name, workTypes: ["sewing"], … } }
 */
export function createCallerOperations(
  options: Pick<PlatformOptions, "schedule">,
  server: Pick<PlatformServer, "configuration">,
) {
  const appointment = createScheduleOperations(options.schedule)["appointment-read"].output;
  const { words, company } = server.configuration;
  return {
    "staff-own-read": {
      name: "staff-own-read",
      way: "read" as const,
      description:
        "Reads the caller's own staff member (the one linked to their Account), with its work types' identifiers, or null when the caller has none: whose timer and time a person's screens show.",
      input: z.object({}),
      output: z.object({
        staffMember: z
          .object({
            id,
            name: z.string(),
            accountId: id.nullable(),
            createdAt: z.date(),
            workTypes: z.array(z.string()),
          })
          .nullable(),
      }),
      run: (database: Database, _input: object, context: OperationContext) =>
        readOwnStaffMember(database, context.accountId),
    },
    "task-type-list": {
      name: "task-type-list",
      way: "read" as const,
      description:
        "Lists every task type by identifier, each with its name in the locale asked for (the company's first language unless given): what screens name tasks with.",
      input: z.object({ locale: z.string().max(10).optional() }),
      output: z.array(z.object({ id, identifier: z.string(), name: z.string() })),
      run: async (database: Database, { locale = company.locales[0]! }: { locale?: string }) => {
        const named = words[locale] ?? {};
        return (
          await database.selectFrom("task_type").select(["id", "identifier"]).orderBy("identifier").execute()
        ).map((type) => ({ ...type, name: named[`platform.task_type.${type.identifier}`] ?? type.identifier }));
      },
    },
    "appointment-client-list": {
      name: "appointment-client-list",
      way: "read" as const,
      description:
        "Lists the visits booked for a client's jobs' tasks (every client's when none is given), by start, within a time when given (from inclusive, to exclusive), each with its task, its job and the appointment.",
      input: z.object({ clientPartyId: id.optional(), from: instant.optional(), to: instant.optional() }),
      output: z.array(z.object({ taskId: id, jobId: id, appointment })),
      run: (database: Database, input: { clientPartyId?: string; from?: Date; to?: Date }) =>
        listClientVisits(database, input),
    },
  };
}
