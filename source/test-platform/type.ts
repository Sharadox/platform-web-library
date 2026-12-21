import type { Kysely } from "kysely";
import type { TestServer } from "@sharadox/account-web-library/test-server/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** A platform for tests: the account system's test server and the platform's tables in the same database. */
export interface TestPlatform extends TestServer {
  /** The database on the platform's search path (`platform, account, public`). */
  database: Kysely<PlatformDatabase>;
}
