import type { Access } from "@sharadox/account-web-library/access-read/type";
import { askPlatformWay } from "@sharadox/platform-web-library/platform-way-ask";
import type { PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformWay, PlatformWays } from "@sharadox/platform-web-library/platform-way-read/type";

/**
 * Whether an Access may do each way of the platform's Actions asked (the account system's `may`), for screens that
 * show what the account can't do as disabled up front. A way that only waits for a fresh Authentication
 * (`configuration:write`, `staff:write`) is the account's: the screen shows it, and the server's `authentication`
 * refusal asks to confirm it's you. No Access may do nothing. The server still refuses every operation itself. With a
 * `memory` (a screen's), each way is asked once for the whole request.
 *
 * @example
 * await readPlatformWays(server, access, [{ action: "job", way: "create" }]); // { "job:create": true }
 */
export async function readPlatformWays(
  server: PlatformServer,
  access: Access | null,
  ways: readonly PlatformWay[],
  memory?: PlatformCallMemory,
): Promise<PlatformWays> {
  const answers = await Promise.all(
    ways.map(async ({ action, way }) => {
      if (!access) return false;
      const answer = await askPlatformWay(server, access, action, way, memory);
      return answer.allowed || answer.reason === "authentication";
    }),
  );
  return Object.fromEntries(ways.map(({ action, way }, index) => [`${action}:${way}`, answers[index]!]));
}
