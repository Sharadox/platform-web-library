import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * Reads through the site's server action, in the browser (the next page of a list, a lookup before a change): the
 * operation's result, or a rejection naming the refusal's reason.
 *
 * @example
 * const readPartyPage = (cursor: string) => performRead<Page<PartySummary>>(perform, "party-list", { role, cursor });
 */
export async function performRead<Result>(perform: PlatformPerform, name: string, input?: unknown): Promise<Result> {
  const answer = await perform(name, input);
  if (isRefusal(answer)) throw new Error(`${name}: ${answer.reason}`);
  return answer.result as Result;
}
