import { sql, type Kysely } from "kysely";
import { migrate } from "@sharadox/database-web-library/migration";
import { checkIdentifier } from "@sharadox/database-web-library/identifier";
import { libraryMigrationName, PLATFORM_LIBRARIES } from "@sharadox/platform-web-library/platform-library";
import type { PlatformMigrationOptions } from "@sharadox/platform-web-library/platform-migration/type";

/**
 * Brings the platform's schema (`platform` unless told; made when missing) up to date: every domain library's
 * migrations, then the platform's own (`PLATFORM_LIBRARIES`' order), each library's forward only, in one transaction
 * behind a lock, refusing an edited or removed migration, recorded in its own table. It runs on one connection with
 * the schema first in its search path, then puts that connection's search path back. Returns the names it applied,
 * each `<library>/<name>`. Run it as a deploy step (the build, with the unpooled address), before the new code
 * serves anyone, after the account system's own migrations (`migrateAccountSystem`).
 *
 * @example
 * await migratePlatform(database); // ["party/0001-party", …, "platform/0004-backup-grant"], or [] when up to date
 */
export async function migratePlatform<Schema>(
  database: Kysely<Schema>,
  options: PlatformMigrationOptions = {},
): Promise<string[]> {
  const schema = checkIdentifier(options.schema ?? "platform", "schema");
  return database.connection().execute(async (connection) => {
    const { rows } = await sql<{ path: string }>`select current_setting('search_path') as path`.execute(connection);
    try {
      await sql`create schema if not exists ${sql.id(schema)}`.execute(connection);
      await sql`select set_config('search_path', ${`${schema}, public`}, false)`.execute(connection);
      const applied: string[] = [];
      for (const library of PLATFORM_LIBRARIES) {
        const migrations = [...library.migrations({ ...options, schema })];
        const names = await migrate(connection, migrations, { table: library.table });
        applied.push(...names.map((name) => libraryMigrationName(library, name)));
      }
      return applied;
    } finally {
      await sql`select set_config('search_path', ${rows[0]!.path}, false)`.execute(connection);
    }
  });
}
