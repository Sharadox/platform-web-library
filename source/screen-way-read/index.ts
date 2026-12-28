import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import type { ScreenWays } from "@sharadox/platform-web-library/screen-way-read/type";

/**
 * Whether the account may use each control of a screen: true when any one of its ways is allowed (`screen.may`).
 * Started on the server and handed to the screen's client pieces as a Promise, so nothing waits for it.
 *
 * @example
 * const ways = readScreenWays(screen, { move: [{ action: "stock", way: "write" }] }); // Promise<{ move: boolean }>
 */
export async function readScreenWays<Key extends string>(
  screen: Pick<PlatformScreen, "may">,
  ways: ScreenWays<Key>,
): Promise<Record<Key, boolean>> {
  const entries = await Promise.all(
    Object.entries<ScreenWays<Key>[Key]>(ways).map(async ([key, alternatives]) => {
      const allowed = await Promise.all(alternatives.map(({ action, way }) => screen.may(action, way)));
      return [key, allowed.includes(true)] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Key, boolean>;
}
