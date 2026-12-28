import type { Access } from "@sharadox/account-web-library/access-read/type";
import { mayEach } from "@sharadox/account-web-library/authorization-check";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformCallMemory, PlatformWayAnswer } from "@sharadox/platform-web-library/platform-call-memory/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformWay, PlatformWays } from "@sharadox/platform-web-library/platform-way-read/type";

/**
 * Whether an Access may do each way of the platform's Actions asked (the account system's `may`), for screens that
 * show what the account can't do as disabled up front. A way that only waits for a fresh Authentication
 * (`configuration:write`, `staff:write`) is the account's: the screen shows it, and the server's `authentication`
 * refusal asks to confirm it's you. No Access may do nothing. The server still refuses every operation itself. The
 * ways are asked together (account-web-library's `mayEach`, a few statements however many); with a `memory` (a
 * screen's), each way is asked once for the whole request, with `askPlatformWay`'s answers.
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
  const keyOf = ({ action, way }: PlatformWay) => `${action}:${way}`;
  // Without a memory, the answers are kept for this call only.
  const known = memory?.ways ?? new Map<string, Promise<PlatformWayAnswer>>();
  if (access) {
    // The ways not asked yet, asked together (`mayEach`): a few statements however many.
    const unknown = [...new Map(ways.filter((one) => !known.has(keyOf(one))).map((one) => [keyOf(one), one]))];
    if (unknown.length > 0) {
      const asked = onAccountPath(server.database, (database) =>
        mayEach(database, {
          access,
          applicationIdentifier: server.configuration.application.identifier,
          ways: unknown.map(([, { action, way }]) => ({ actionIdentifier: action, way })),
        }),
      );
      unknown.forEach(([key], index) =>
        known.set(
          key,
          asked.then((answers) => answers[index]!),
        ),
      );
    }
  }
  const answers = await Promise.all(
    ways.map(async (one) => {
      if (!access) return false;
      const answer = await known.get(keyOf(one))!;
      return answer.allowed || answer.reason === "authentication";
    }),
  );
  return Object.fromEntries(ways.map((one, index) => [keyOf(one), answers[index]!]));
}
