import { may } from "@sharadox/account-web-library/authorization-check";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { Way } from "@sharadox/account-web-library/way/type";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformCallMemory, PlatformWayAnswer } from "@sharadox/platform-web-library/platform-call-memory/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Whether an Access may do a way of a platform Action: the account system's answer (`may`), asked once per
 * `memory` (a page's reads and its `may` share it), every time without one.
 *
 * @example
 * const { allowed, reason } = await askPlatformWay(server, access, "job", "write", memory);
 */
export function askPlatformWay(
  server: PlatformServer,
  access: Access,
  action: string,
  way: Way,
  memory?: PlatformCallMemory,
): Promise<PlatformWayAnswer> {
  const key = `${action}:${way}`;
  const known = memory?.ways.get(key);
  if (known) return known;
  const answer = onAccountPath(server.database, (database) =>
    may(database, {
      access,
      applicationIdentifier: server.configuration.application.identifier,
      actionIdentifier: action,
      way,
    }),
  );
  memory?.ways.set(key, answer);
  return answer;
}
