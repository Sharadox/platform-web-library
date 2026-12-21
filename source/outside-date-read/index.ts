import type { Kysely } from "kysely";
import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The given tasks' appointment days (work-web-library's `readOutsideDates`), by task id: the day its appointment
 * (`task_appointment`, not canceled) starts in the company's time zone, one of the dates a task's available date is
 * the latest of.
 *
 * @example
 * const options = { …, readOutsideDates: (database, taskIds) => readOutsideDates(database, taskIds, server) };
 */
export async function readOutsideDates(
  database: Kysely<PlatformDatabase>,
  taskIds: readonly string[],
  { configuration }: Pick<PlatformServer, "configuration">,
): Promise<Map<string, string>> {
  if (taskIds.length === 0) return new Map();
  const rows = await database
    .selectFrom("task_appointment as link")
    .innerJoin("appointment", "appointment.id", "link.appointment_id")
    .select(["link.task_id", "appointment.starts_at"])
    .where("link.task_id", "in", taskIds)
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("appointment_canceled as canceled")
            .whereRef("canceled.appointment_id", "=", "appointment.id"),
        ),
      ),
    )
    .execute();
  return new Map(
    rows.map((row) => [row.task_id, zonedParts(new Date(row.starts_at), configuration.company.timeZone).date]),
  );
}
