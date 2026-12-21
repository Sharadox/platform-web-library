import type { AccessType } from "@sharadox/account-web-library/access-type/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

/** A test account signed in: its id and an Access token for the platform. */
export interface TestPlatformCaller {
  accountId: string;
  accessId: string;
  token: string;
}

/** How a test account signs in: its platform Roles, and the Access's type and specific Authorizations. */
export interface TestPlatformCallerOptions {
  /** The platform Roles given by hand (the Index Role is every account's). */
  roles?: readonly string[];
  /**
   * `human` (the default): a sign-in on the parent Application, as the session cookie holds; any other type is an
   * Access of the platform's own Application, as a Bearer token is.
   */
  type?: AccessType;
  /** Limits the Access to these ways of the platform's Actions (`{ action: "job", way: "read" }`). */
  authorizations?: readonly { action: string; way: "create" | "read" | "write" | "delete" }[];
  /** When an Authentication last completed on the Access (for the ways that need a fresh one). */
  authenticatedAt?: Date;
}

/** A platform set up for tests: the account system's Applications, the platform's Actions and Roles, a server. */
export interface TestPlatformServer {
  platform: TestPlatform;
  server: PlatformServer;
  /** The Applications' owner (given the configuration's `ownerRoles`). */
  ownerAccountId: string;
  /** The platform's Application in the account system. */
  applicationId: string;
  /** Each platform Role identifier's id. */
  roleIds: Readonly<Record<string, string>>;
  /** Makes an account (named after its Identifier, `<identifier>@example.com`) and signs it in. */
  createCaller: (identifier: string, options?: TestPlatformCallerOptions) => Promise<TestPlatformCaller>;
  close: () => Promise<void>;
}
