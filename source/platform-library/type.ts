import type { Migration } from "@sharadox/database-web-library/migration/type";
import type { PlatformMigrationOptions } from "@sharadox/platform-web-library/platform-migration/type";

/** A library whose tables live in the platform's schema: its name, its migration records' table and its migrations. */
export interface PlatformLibrary {
  /** The name its applied migrations are given (`party` → `party/0001-party`). */
  name: string;
  /** Where its applied migrations are recorded, in the schema (`party_migration`). */
  table: string;
  /** Its migrations, for the schema and the account tables given. */
  migrations: (options: PlatformMigrationOptions) => readonly Migration[];
}
