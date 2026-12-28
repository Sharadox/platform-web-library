/** What `checkPlatformMigrations` finds: each name `<library>/<name>`. */
export interface PlatformMigrationCheck {
  /** Migrations this code would apply. */
  pending: string[];
  /** Migrations the database applied that this code doesn't know (a newer branch's). */
  unknown: string[];
}
