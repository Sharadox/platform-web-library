import { zonedParts, zonedTime } from "@sharadox/time-web-library/zoned-time";
import type { PlatformClosure } from "@sharadox/platform-web-library/platform-configuration/type";

/** The day after a `yyyy-mm-dd` day. */
const dayAfter = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/**
 * The first moment the company is open from `moment` on: `moment` itself, or, when its day (in `timeZone`) falls in a
 * closure (a holiday, `scheduling.closures`), the start of the first day after it (closures one after the other are
 * skipped together). The slots suggested to a client start there.
 *
 * @example
 * readOpenMoment(new Date("2026-12-23T10:00:00Z"), [{ from: "2026-12-23", to: "2027-01-03" }], "Europe/Lisbon");
 * // 2027-01-04T00:00:00.000Z
 */
export function readOpenMoment(moment: Date, closures: readonly PlatformClosure[], timeZone: string): Date {
  let day = zonedParts(moment, timeZone).date;
  let moved = false;
  for (let closure = find(closures, day); closure; closure = find(closures, day)) {
    day = dayAfter(closure.to);
    moved = true;
  }
  return moved ? zonedTime(day, "00:00", timeZone) : moment;
}

/** The closure a day falls in, if any. */
const find = (closures: readonly PlatformClosure[], day: string) =>
  closures.find((closure) => closure.from <= day && day <= closure.to);
