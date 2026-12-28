import { sql, type Kysely } from "kysely";
import { createTestServer } from "@sharadox/account-web-library/test-server";
import { migratePlatform } from "@sharadox/platform-web-library/platform-migrate";
import { PLATFORM_SEARCH_PATH } from "@sharadox/platform-web-library/account-path";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

/**
 * A platform for tests: account-web-library's test server (its account system migrated in memory, the Application
 * `example` on `development`, an Email channel that keeps what it sends) with the platform's tables migrated into
 * `platform` beside it, the connection on the platform's search path. Account functions run on it through
 * `onAccountPath`. For this library's tests and applications' own.
 *
 * @example
 * const platform = await createTestPlatform();
 * await platform.database.selectFrom("job").selectAll().execute();
 * await platform.close();
 */
export async function createTestPlatform(): Promise<TestPlatform> {
  const test = await createTestServer();
  await migratePlatform(test.server.database);
  await sql`select set_config('search_path', ${PLATFORM_SEARCH_PATH}, false)`.execute(test.server.database);
  return { ...test, database: test.server.database as unknown as Kysely<PlatformDatabase> };
}
