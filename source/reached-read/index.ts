import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/**
 * A page's read through an operation, asked only when the account may read it (`screen.mayRead`: any of the
 * operation's access alternatives in the registry is one of its ways): otherwise it holds `empty` at once and is never
 * asked, so the page never sends a refusal (an error the browser gets and the server logs on every visit). A screen
 * that can't tell (a fixture's) reads. Its refusal, if the server still refuses (a scope), waits for its section.
 *
 * @example
 * const vehicles = readReached(screen, "vehicle-list", { includeRetired: true }, { items: [], nextCursor: null });
 */
export function readReached<Result>(
  screen: Pick<PlatformScreen, "read" | "mayRead">,
  name: string,
  input: unknown,
  empty: Result,
): Promise<Result> {
  return readAllowed(screen.mayRead?.(name) ?? true, () => screen.read<Result>(name, input), empty);
}
