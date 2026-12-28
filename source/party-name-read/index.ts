import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/**
 * The names of some Parties (clients, payers, referrers), each read once through `party-read`, by id: what a list of
 * several Parties' things shows beside each. A Party the account may not read is left out (its things show without a
 * name). Call it on the server, in a promise the page hands its section, never awaited in the page.
 *
 * @example
 * const names = requests.then((items) => readPartyNames(screen, items.map((item) => item.payerPartyId)));
 */
export async function readPartyNames(
  screen: Pick<PlatformScreen, "read">,
  partyIds: Iterable<string>,
): Promise<Record<string, string>> {
  const unique = [...new Set(partyIds)];
  const read = await Promise.all(
    unique.map((partyId) =>
      screen.read<{ name: string }>("party-read", { partyId }).then(
        (party) => [partyId, party.name] as const,
        () => undefined,
      ),
    ),
  );
  return Object.fromEntries(read.filter((entry) => entry !== undefined));
}
