import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { readTaskSummaries } from "@sharadox/work-web-library/task-summary-read";
import { createScheduleOperations } from "@sharadox/schedule-web-library/schedule-operation";
import { readAppointment } from "@sharadox/schedule-web-library/appointment-read";
import { updateJob } from "@sharadox/work-web-library/job-update";
import { readClientAddress } from "@sharadox/platform-web-library/client-address-read";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import { isOpenJob, OPEN_JOB_STATES } from "@sharadox/platform-web-library/platform-scope";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

type Database = Kysely<PlatformDatabase>;
type Options = Pick<PlatformOptions, "schedule" | "workOperations">;

const id = z.uuid();

/** A job's client's address, set as the job's (`readClientAddress`), or null while the client has none. */
async function clientAddressOf(database: Database, jobId: string) {
  const { client_party_id } = await database
    .selectFrom("job")
    .select("client_party_id")
    .where("id", "=", jobId)
    .executeTakeFirstOrThrow();
  const addressId = await readClientAddress(database, client_party_id);
  if (addressId !== null) await updateJob(database as never, { jobId, addressId });
  return addressId;
}

/** The open visit tasks: of a visit task type, neither finished nor canceled. */
function listOpenVisitTasks(database: Database) {
  return database
    .selectFrom("task")
    .innerJoin("task_type_visit as visit", "visit.task_type_id", "task.task_type_id")
    .select("task.id")
    .where(({ exists, not, selectFrom }) =>
      not(exists(selectFrom("task_finished").select("id").whereRef("task_finished.task_id", "=", "task.id"))),
    )
    .where(({ exists, not, selectFrom }) =>
      not(exists(selectFrom("task_canceled").select("id").whereRef("task_canceled.task_id", "=", "task.id"))),
    )
    .orderBy("task.id")
    .execute();
}

/**
 * The visit tasks to schedule: every open visit task of an open job (`OPEN_JOB_STATES`), titled with its task type's
 * words in `locale` and its job's number, with its client's name, the day it can be done, and its appointment while
 * one stands (a canceled one leaves it without).
 */
async function listVisitTasks(
  database: Database,
  options: Options,
  server: Pick<PlatformServer, "configuration">,
  locale: string,
) {
  const tasks = await listOpenVisitTasks(database);
  const places = await readTaskPlaces(
    database,
    tasks.map((task) => task.id),
  );
  const open = new Set<string>();
  for (const jobId of new Set([...places.values()].map((place) => place.jobId)))
    if (await isOpenJob(database, jobId)) open.add(jobId);
  const taskIds = [...places].filter(([, place]) => open.has(place.jobId)).map(([taskId]) => taskId);
  if (taskIds.length === 0) return [];
  const summaries = await readTaskSummaries(database, taskIds, options.workOperations);
  const jobs = await database
    .selectFrom("job")
    .innerJoin("party", "party.id", "job.client_party_id")
    .select(["job.id", "job.number", "party.name"])
    .where("job.id", "in", [...new Set(summaries.map((task) => task.jobId))])
    .execute();
  const types = await database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const links = await database
    .selectFrom("task_appointment")
    .select(["task_id", "appointment_id"])
    .where("task_id", "in", taskIds)
    .execute();
  const words = server.configuration.words[locale] ?? {};
  return Promise.all(
    summaries.map(async (task) => {
      const job = jobs.find((found) => found.id === task.jobId)!;
      const identifier = types.find((type) => type.id === task.taskTypeId)!.identifier;
      const link = links.find((found) => found.task_id === task.id);
      const appointment = link ? await readAppointment(database, link.appointment_id) : null;
      const standing = appointment && appointment.state !== "canceled" ? appointment : null;
      return {
        taskId: task.id,
        jobId: task.jobId,
        title: `${words[`platform.task_type.${identifier}`] ?? identifier} · ${job.number}`,
        clientName: job.name,
        readyOn: task.availableOn,
        appointmentId: standing?.id ?? null,
        appointment: standing,
      };
    }),
  );
}

/**
 * The platform's own operations that schedule the work's visits (the links between a task and its appointment are
 * the platform's, `task_appointment`):
 * - `task-visit-list`: the open visit tasks of open jobs (`OPEN_JOB_STATES`), each titled "<task type> · <job
 *   number>" in the reader's language, with its client's name, the day it can be done and its standing appointment;
 * - `task-appointment-create`: books a visit task's appointment through schedule-web-library's `appointment-create`
 *   (a time, or slots for the client to choose from), at the job's address unless another is given (else its
 *   client's, which becomes the job's: `readClientAddress`), once while it
 *   stands (a canceled one is replaced).
 *
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createVisitOperations(options, server);
 * await operations["task-appointment-create"].run(database, { taskId, startsAt, endsAt });
 */
export function createVisitOperations(options: Options, server: Pick<PlatformServer, "configuration">) {
  const create = createScheduleOperations(options.schedule)["appointment-create"];
  const input = (create.input as unknown as z.ZodObject).extend({ taskId: id, addressId: id.optional() });
  const visit = z.object({
    taskId: id,
    jobId: id,
    title: z.string(),
    clientName: z.string(),
    readyOn: z.iso.date().nullable(),
    appointmentId: id.nullable(),
    appointment: create.output.nullable(),
  });
  return {
    "task-visit-list": {
      name: "task-visit-list",
      way: "read" as const,
      description: `Lists the visit tasks to schedule (collections, deliveries, installations, measurements): every open visit task of a job still open (${OPEN_JOB_STATES.join(", ")}), each titled with its task type's words in the locale (the company's first unless given) and its job's number, with its client's name, the day it can be done, and its appointment while one stands.`,
      input: z.object({ locale: z.string().max(10).optional() }),
      output: z.array(visit),
      run: (database: Database, { locale = server.configuration.company.locales[0]! }: { locale?: string }) =>
        listVisitTasks(database, options, server, locale),
    },
    "task-appointment-create": {
      name: "task-appointment-create",
      way: "create" as const,
      description:
        "Books a visit task's appointment: with its time (planned, to be confirmed) or slots for the client to choose from (tentative), booking teams, people and vehicles, at the job's address unless another is given (a job without one takes its client's first address, which becomes the job's). Refusals: task-missing, task-not-visit, task-appointment-exists (one stands already: cancel it first), address-missing (neither the job nor its client has an address), and appointment-create's (time-invalid, conflicts).",
      input,
      output: create.output,
      run: (database: Database, { taskId, addressId, ...rest }: { taskId: string; addressId?: string }) =>
        inTransaction(database, async (transaction) => {
          const task = await transaction
            .selectFrom("task")
            .leftJoin("task_type_visit as visit", "visit.task_type_id", "task.task_type_id")
            .select(["task.id", "visit.id as visit_id"])
            .where("task.id", "=", taskId)
            .executeTakeFirst();
          if (!task) throw new WorkRefusal("task-missing", { taskId });
          if (!task.visit_id) throw new WorkRefusal("task-not-visit", { taskId });
          const link = await transaction
            .selectFrom("task_appointment")
            .select(["id", "appointment_id"])
            .where("task_id", "=", taskId)
            .executeTakeFirst();
          if (link && (await readAppointment(transaction, link.appointment_id))!.state !== "canceled")
            throw new WorkRefusal("task-appointment-exists", { appointmentId: link.appointment_id });
          const { jobId } = (await readTaskPlaces(transaction, [taskId])).get(taskId)!;
          const address =
            addressId ??
            (
              await transaction
                .selectFrom("job_address")
                .select("address_id")
                .where("job_id", "=", jobId)
                .executeTakeFirst()
            )?.address_id;
          // A job without an address is visited at its client's, which becomes the job's.
          const visited = address ?? (await clientAddressOf(transaction, jobId));
          if (visited === null) throw new WorkRefusal("address-missing", { jobId });
          const appointment = await create.run(transaction as never, { ...rest, addressId: visited } as never);
          if (link) await transaction.deleteFrom("task_appointment").where("id", "=", link.id).execute();
          await transaction
            .insertInto("task_appointment")
            .values({ task_id: taskId, appointment_id: appointment.id })
            .execute();
          return appointment;
        }),
    },
  };
}
