import type { Access } from "@sharadox/account-web-library/access-read/type";
import { readCallerParties } from "@sharadox/platform-web-library/caller-party-read";
import { PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";
import { readPlatformWays } from "@sharadox/platform-web-library/platform-way-read";
import type { PlatformAreaKey } from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";

/**
 * The areas an Access may read, in the menu's order: each whose read ways it may do any one of (the account
 * system's `may`), and a client's own areas only once its account is linked to a Party; Home first, once it may read
 * any other. Action-driven, so the menu
 * follows whatever the configuration's Roles allow. No Access reads none. With the request's `memory` (its page's
 * screen's), the page asks none of these ways again.
 *
 * @example
 * const allowed = await readPlatformAreaKeys(server, access); // ["home", "feed", "scan", "job"]
 * platformAreas({ locale, allowed });
 */
export async function readPlatformAreaKeys(
  server: PlatformServer,
  access: Access | null,
  memory?: PlatformCallMemory,
): Promise<PlatformAreaKey[]> {
  if (!access) return [];
  const ways = await readPlatformWays(
    server,
    access,
    PLATFORM_AREAS.flatMap((area) => area.read),
    memory,
  );
  const linked = (await readCallerParties(server.database, access.accountId)).length > 0;
  const keys = PLATFORM_AREAS.filter(
    (area) => (!area.linkedParty || linked) && area.read.some(({ action, way }) => ways[`${action}:${way}`]),
  ).map((area) => area.key);
  // Home is whoever may read another area's start.
  return keys.length > 0 ? ["home", ...keys] : [];
}
