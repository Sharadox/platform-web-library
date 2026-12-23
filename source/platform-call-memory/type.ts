import type { AuthorizationAnswer } from "@sharadox/account-web-library/authorization-check/type";
import type { PlatformCaller } from "@sharadox/platform-web-library/platform-operation/type";

/** The person a proof copies: the Account's Name, Identifier and first verified Email, or null without one. */
export interface PlatformCallPerson {
  name: string;
  identifier: string;
  email: string;
}

/** Who calls, as the account system answers it once for a request. */
export interface PlatformCallerRead {
  caller: PlatformCaller;
  person: PlatformCallPerson | null;
  applicationId: string;
}

/** The account system's answer to whether the Access may do a way of an Action. */
export type PlatformWayAnswer = AuthorizationAnswer;

/**
 * What the calls of one request with one Access share (a page's many reads): who calls, and each way's answer, asked
 * once. Made for one request and dropped with it, so a change of Roles counts from the next request.
 */
export interface PlatformCallMemory {
  caller?: Promise<PlatformCallerRead>;
  /** By `<action>:<way>`. */
  ways: Map<string, Promise<PlatformWayAnswer>>;
}
