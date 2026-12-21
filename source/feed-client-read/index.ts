import type { FeedEntry } from "@sharadox/work-web-library/feed-order/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/** The most clients named at once (the rest have no chip). */
const MAXIMUM = 40;

/**
 * The names of the feed's clients by Party id, once the feed is there, each read once through `party-read`; a
 * client the person may not read (or a feed that couldn't be read) is left out, so it has no filter chip. On the
 * server: the page hands its Promise to `FeedBoard`.
 *
 * @example
 * const feed = screen.read<PlatformFeed>("feed-read", { locale });
 * <FeedBoard feed={feed} clients={readFeedClientNames(screen, feed)} … />
 */
export async function readFeedClientNames(
  screen: PlatformScreen,
  feed: Promise<PlatformFeed>,
): Promise<Record<string, string>> {
  const answer = await feed.catch(() => null);
  if (!answer) return {};
  const ids = [
    ...new Set(Object.values(answer.feed).flatMap((entries) => entries.map((entry: FeedEntry) => entry.task.clientId))),
  ];
  const names = await Promise.all(
    ids.slice(0, MAXIMUM).map(async (partyId) => {
      const party = await screen.read<{ name: string }>("party-read", { partyId }).catch(() => null);
      return party ? [[partyId, party.name] as const] : [];
    }),
  );
  return Object.fromEntries(names.flat());
}
