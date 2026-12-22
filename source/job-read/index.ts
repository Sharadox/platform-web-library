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
 * A page of the jobs in any of several states (Accepted and Booked), one state after the other through `job-list`:
 * the cursor is `<state's place>:<that state's cursor>`, so a state's last page leads to the next state's first.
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
  const [place, ...rest] = cursor === null ? ["0"] : cursor.split(":");
  const index = Number(place);
  const own = rest.join(":");
  const page = await read<JobPage>("job-list", { state: states[index], ...(own ? { cursor: own } : {}) });
  const nextCursor =
    page.nextCursor !== null ? `${index}:${page.nextCursor}` : index + 1 < states.length ? `${index + 1}:` : null;
  return { items: page.items, nextCursor };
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
