import { runPlatformOperation } from "@sharadox/platform-web-library/platform-operation-run";
import { createPlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory";
import { readPlatformWays } from "@sharadox/platform-web-library/platform-way-read";
import { readParty } from "@sharadox/party-web-library/party-read";
import { readCallerParties } from "@sharadox/platform-web-library/caller-party-read";
import type { PlatformCall } from "@sharadox/platform-web-library/platform-operation-run/type";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformScreen, PlatformScreenInput } from "@sharadox/platform-web-library/platform-screen/type";

/** A read the registry refused: its reason (`authorization`, `scope`, a library's own…). */
export class PlatformScreenRefusal extends Error {
  readonly reason: string;
  constructor(name: string, reason: string) {
    super(`${name}: ${reason}`);
    this.name = "PlatformScreenRefusal";
    this.reason = reason;
  }
}

/**
 * Runs an operation for a screen, as the API does (`runPlatformOperation`: the Access's Roles, scopes and hidden
 * prices), answering its result or its refusal's reason. The site's one `"use server"` action calls it with the
 * session's Access, so a screen can do exactly what an agent can.
 *
 * @example
 * "use server";
 * export async function perform(name: string, input?: unknown) {
 *   return performPlatformOperation({ server, registry, access: await readSessionAccess(), name, input });
 * }
 */
export async function performPlatformOperation(call: PlatformCall): Promise<PlatformScreenAnswer> {
  const answer = await runPlatformOperation(call);
  return answer.status === 200 ? { result: answer.result } : { reason: answer.refused };
}

/**
 * A page body's `PlatformScreen`, on the server: reads through the registry with the session's Access (rejecting
 * with `PlatformScreenRefusal` when refused, so a section's boundary shows it couldn't load), the site's action,
 * the configuration's words in the locale, its numbering style, `may` and `mayRead`, and whether the account is linked to a client
 * Party (`linkedClient`, read once a page).
 *
 * @example
 * const screen = createPlatformScreen({ server, registry, access, locale, perform });
 * return <FeedPage screen={screen} />;
 */
export function createPlatformScreen({
  server,
  registry,
  access,
  locale,
  perform,
  memory = createPlatformCallMemory(),
}: PlatformScreenInput): PlatformScreen {
  // One page, one request, one Access: who calls and each way are asked once for all of its reads.
  let linkedClient: Promise<boolean> | undefined;
  return {
    locale,
    perform,
    words: server.configuration.words[locale] ?? {},
    allWords: server.configuration.words,
    numberingStyle: server.configuration.quotation.numbering.style ?? "name",
    read: async <Result>(name: string, input: unknown = {}) => {
      const answer = await runPlatformOperation({ server, registry, access, name, input, memory });
      if (answer.status !== 200) throw new PlatformScreenRefusal(name, answer.refused);
      return answer.result as Result;
    },
    may: async (action, way) =>
      (await readPlatformWays(server, access, [{ action, way }], memory))[`${action}:${way}`]!,
    mayRead: async (name) => {
      const alternatives = registry.byName.get(name)?.access;
      if (!alternatives) return false;
      // An email link's operation has none: its token is the proof, signed in or not.
      if (alternatives.length === 0) return true;
      if (!access) return false;
      const ways = await readPlatformWays(server, access, alternatives, memory);
      return alternatives.some(({ action, way }) => ways[`${action}:${way}`]);
    },
    linkedClient: () =>
      (linkedClient ??= access
        ? readCallerParties(server.database, access.accountId)
            .then((partyIds) => Promise.all(partyIds.map((partyId) => readParty(server.database, partyId))))
            .then((parties) => parties.some((party) => party?.roles.includes("client")))
        : Promise.resolve(false)),
  };
}
