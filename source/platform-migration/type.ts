/** Where the platform's tables go, and what they reference outside it (the same options for every library). */
export interface PlatformMigrationOptions {
  /** The schema of every table (`platform` by default). */
  schema?: string;
  /** The accounts' table (`account.account` by default). */
  accountTable?: string;
  /** The Roles' table (`account.role` by default). */
  roleTable?: string;
  /** The table of whoever acts, which the audit columns reference (`account.application_account` by default). */
  actorTable?: string;
}

/** A foreign key the platform adds to a column a domain library names by id only (its `*_OUTSIDE_REFERENCES`). */
export interface PlatformOutsideKey {
  table: string;
  column: string;
  /** The other library's table, in the same schema. */
  references: string;
  /** `restrict`: the other row can't go while this one points at it; `cascade`: this one goes with it. */
  onDelete: "restrict" | "cascade";
}
