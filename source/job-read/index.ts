import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import type { JobState } from "@sharadox/work-web-library/job-state/type";
import type { JobPage, JobRead } from "@sharadox/platform-web-library/job-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

/** A refused read through the site's action, as `screen.read` rejects. */
export class JobReadRefusal extends Error {
  readonly reason: string;
  constructor(name: string, reason: string) {
    super(`${name}: ${reason}`);
    this.name = "JobReadRefusal";
    this.reason = reason;
  }
}

/**
 * Reads through the site's action in the browser as `screen.read` does on the server: the result, or a rejection
 * (`JobReadRefusal`) with the refusal's reason.
 *
 * @example
 * const page = await readThrough(perform)<JobPage>("job-list", { state: "draft" });
 */
export function readThrough(perform: PlatformPerform): JobRead {
  return async <Result>(name: string, input?: unknown) => {
    const answer = await perform(name, input);
    if (isRefusal(answer)) throw new JobReadRefusal(name, answer.reason);
    return answer.result as Result;
  };
}

/**
 * A page of the jobs in any of several states (the open jobs; Accepted and Booked), every state's page at once
 * through `job-list`, so a table of several states shows them all from its first page: the cursor holds each state
 * still to page on with its own cursor (JSON), and a state at its end is asked no more.
 *
 * @example
 * const first = await readJobStatesPage(screen.read, ["accepted", "booked"]);
 * const next = await readJobStatesPage(screen.read, ["accepted", "booked"], first.nextCursor);
 */
export async function readJobStatesPage(
  read: JobRead,
  states: readonly JobState[],
  cursor: string | null = null,
): Promise<JobPage> {
  // The cursor holds each state still to page on with its own cursor ("" for its first page).
  const going: Record<string, string> =
    cursor === null ? Object.fromEntries(states.map((state) => [state, ""])) : JSON.parse(cursor);
  const asked = states.filter((state) => Object.hasOwn(going, state));
  const pages = await Promise.all(
    asked.map((state) => read<JobPage>("job-list", { state, ...(going[state] ? { cursor: going[state] } : {}) })),
  );
  const next = Object.fromEntries(
    asked.flatMap((state, index) => (pages[index]!.nextCursor === null ? [] : [[state, pages[index]!.nextCursor]])),
  );
  return {
    items: pages.flatMap((page) => page.items),
    nextCursor: Object.keys(next).length === 0 ? null : JSON.stringify(next),
  };
}

/**
 * The names of parties by id (`party-read`, one each, at once), leaving out any the account may not read.
 *
 * @example
 * const names = await readPartyNames(screen.read, ["0190…"]); // { "0190…": "Ana Ferreira" }
 */
export async function readPartyNames(read: JobRead, partyIds: readonly string[]): Promise<Record<string, string>> {
  const unique = [...new Set(partyIds)];
  const parties = await Promise.all(
    unique.map((partyId) => read<{ id: string; name: string }>("party-read", { partyId }).catch(() => null)),
  );
  return Object.fromEntries(parties.flatMap((party) => (party ? [[party.id, party.name]] : [])));
}

/**
 * The same promise, marked as handled: a read whose section never shows (an account without the way) rejects
 * without an unhandled rejection, while a section that shows still sees the rejection.
 *
 * @example
 * const invoices = quiet(screen.read("invoice-list", { customerPartyId }));
 */
export function quiet<Result>(promise: Promise<Result>): Promise<Result> {
  promise.catch(() => {});
  return promise;
}
