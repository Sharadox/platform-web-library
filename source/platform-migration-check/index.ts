import { sql, type Kysely } from "kysely";
import { checkIdentifier } from "@sharadox/database-web-library/identifier";
import { libraryMigrationName, PLATFORM_LIBRARIES } from "@sharadox/platform-web-library/platform-library";
import type { PlatformMigrationOptions } from "@sharadox/platform-web-library/platform-migration/type";
import type { PlatformMigrationCheck } from "@sharadox/platform-web-library/platform-migration-check/type";

/**
 * What `migratePlatform` would apply, and what the database applied that this code doesn't know, reading only (no
 * lock, no table made), whatever the session's search path: for deployments that must not migrate a shared database
 * (feature previews), which refuse to start while anything is pending. Two statements, whatever the libraries.
 *
 * @example
 * const { pending, unknown } = await checkPlatformMigrations(database);
 * if (pending.length > 0) throw new Error(`The platform's database is behind: ${pending.join(", ")}`);
 */
export async function checkPlatformMigrations<Schema>(
  database: Kysely<Schema>,
  options: PlatformMigrationOptions = {},
): Promise<PlatformMigrationCheck> {
  const schema = checkIdentifier(options.schema ?? "platform", "schema");
  const tables = PLATFORM_LIBRARIES.map((library) => `${schema}.${library.table}`);
  // Which records' tables there are, then every record of those, in one statement each.
  const { rows: found } = await sql<{ name: string; found: string | null }>`
    select listed.name, to_regclass(listed.name)::text as found from unnest(${tables}::text[]) as listed(name)
  `.execute(database);
  const present = tables.filter((table) => found.some((row) => row.name === table && row.found !== null));
  const records =
    present.length === 0
      ? []
      : (
          await sql<{ source: string; name: string }>`${sql.join(
            present.map((table) => sql`select ${table}::text as source, name from ${sql.table(table)}`),
            sql` union all `,
          )}`.execute(database)
        ).rows;
  const pending: string[] = [];
  const unknown: string[] = [];
  PLATFORM_LIBRARIES.forEach((library, index) => {
    const recorded = records.filter((row) => row.source === tables[index]).map((row) => row.name);
    const known = library.migrations({ ...options, schema }).map((migration) => migration.name);
    pending.push(
      ...known.filter((name) => !recorded.includes(name)).map((name) => libraryMigrationName(library, name)),
    );
    unknown.push(
      ...recorded.filter((name) => !known.includes(name)).map((name) => libraryMigrationName(library, name)),
    );
  });
  return { pending, unknown };
}
