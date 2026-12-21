import { sql, type Kysely } from "kysely";
import { checkIdentifier } from "@sharadox/database-web-library/identifier";
import { libraryMigrationName, PLATFORM_LIBRARIES } from "@sharadox/platform-web-library/platform-library";
import type { PlatformMigrationOptions } from "@sharadox/platform-web-library/platform-migration/type";
import type { PlatformMigrationCheck } from "@sharadox/platform-web-library/platform-migration-check/type";

/**
 * What `migratePlatform` would apply, and what the database applied that this code doesn't know, reading only (no
 * lock, no table made), whatever the session's search path: for deployments that must not migrate a shared database
 * (feature previews), which refuse to start while anything is pending.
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
  const pending: string[] = [];
  const unknown: string[] = [];
  for (const library of PLATFORM_LIBRARIES) {
    const table = `${schema}.${library.table}`;
    const { rows: found } = await sql<{ table: string | null }>`select to_regclass(${table})::text as table`.execute(
      database,
    );
    const recorded = found[0]!.table
      ? (await sql<{ name: string }>`select name from ${sql.table(table)}`.execute(database)).rows.map(
          (row) => row.name,
        )
      : [];
    const known = library.migrations({ ...options, schema }).map((migration) => migration.name);
    pending.push(
      ...known.filter((name) => !recorded.includes(name)).map((name) => libraryMigrationName(library, name)),
    );
    unknown.push(
      ...recorded.filter((name) => !known.includes(name)).map((name) => libraryMigrationName(library, name)),
    );
  }
  return { pending, unknown };
}
