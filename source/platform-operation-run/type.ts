import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";

/** One call of an operation: who calls (their Access, never the input), what, and from where. */
export interface PlatformCall {
  server: PlatformServer;
  registry: PlatformRegistry;
  /** The caller's Access (from a Bearer token or the session cookie), or null when there is none. */
  access: Access | null;
  /** The operation's name (`job-read`). */
  name: string;
  /** What the caller sent, parsed with the operation's input schema here. */
  input: unknown;
  /** The request's address and browser, for proofs (an acceptance, an approval). */
  ipAddress?: string | null;
  userAgent?: string | null;
  /**
   * What the request's other calls with the same Access already asked the account system (`createPlatformCallMemory`):
   * who calls and each way, asked once for a whole page. Only within one request.
   */
  memory?: PlatformCallMemory;
}

/**
 * What a call answers, with its HTTP status: the operation's result, or a refusal (`operation` 404, `access` 401,
 * `input`, `limit` and `cursor` 400, the account system's `action`, `authorization`, `prohibition` and
 * `authentication` and the platform's `scope` 403, and the domain libraries' own reasons 409, with their `detail`).
 */
export type PlatformAnswer =
  { status: 200; result: unknown } | { status: 400 | 401 | 403 | 404 | 409; refused: string; detail?: unknown };
