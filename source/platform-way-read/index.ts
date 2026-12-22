import { may } from "@sharadox/account-web-library/authorization-check";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformWay, PlatformWays } from "@sharadox/platform-web-library/platform-way-read/type";

/**
 * Whether an Access may do each way of the platform's Actions asked (the account system's `may`), for screens that
 * show what the account can't do as disabled up front. A way that only waits for a fresh Authentication
 * (`configuration:write`, `staff:write`) is the account's: the screen shows it, and the server's `authentication`
 * refusal asks to confirm it's you. No Access may do nothing. The server still refuses every operation itself.
 *
 * @example
 * await readPlatformWays(server, access, [{ action: "job", way: "create" }]); // { "job:create": true }
 */
export async function readPlatformWays(
  server: PlatformServer,
  access: Access | null,
  ways: readonly PlatformWay[],
): Promise<PlatformWays> {
  const answers = await Promise.all(
    ways.map(async ({ action, way }) => {
      if (!access) return false;
      const answer = await onAccountPath(server.database, (database) =>
        may(database, {
          access,
          applicationIdentifier: server.configuration.application.identifier,
          actionIdentifier: action,
          way,
        }),
      );
      return answer.allowed || answer.reason === "authentication";
    }),
  );
  return Object.fromEntries(ways.map(({ action, way }, index) => [`${action}:${way}`, answers[index]!]));
}
