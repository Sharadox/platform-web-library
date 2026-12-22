import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** One request the rate limit is asked about. */
export interface PlatformLimitQuestion {
  operation: string;
  /** Null for an operation opened by an email's link without an Access (`link`). */
  accountId: string | null;
  accessId: string | null;
  /** The request's address (`x-forwarded-for`'s first entry, or "unknown"). */
  clientAddress: string;
}

/** How the platform's API answers: its server and registry, the session cookies, the trusted origins, the limits. */
export interface PlatformApiOptions {
  server: PlatformServer;
  registry: PlatformRegistry;
  /**
   * The session cookies' names (the account site's: `access` holds the browser's tokens joined by dots, `current`
   * the Access id in use). Left out, only Bearer tokens are read.
   */
  cookieNames?: { access: string; current: string };
  /** The origins a browser's change may come from besides the platform's own (`Origin`), when it carries cookies. */
  origins?: readonly string[];
  /**
   * The rate limit (protection-web-library's, per Access and per address): the seconds to wait before trying again,
   * or null to go on. Left out, nothing is limited here.
   */
  limit?: (question: PlatformLimitQuestion) => Promise<number | null>;
  /** The largest request body read (1 MiB unless told). */
  maximumBytes?: number;
}
