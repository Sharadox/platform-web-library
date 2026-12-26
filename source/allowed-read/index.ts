import { handled } from "@sharadox/platform-web-library/handled-promise";

/**
 * A part of a page's read, asked only when the account may see the part: otherwise it holds `empty` at once and never
 * asks. A page's server sends its hidden parts' promises too (a part's children are drawn before the browser knows it
 * is hidden), so a read the account may not do would be refused, sent to the browser as an error and logged on every
 * visit. An allowed read's refusal is marked handled: it waits for its section's boundary, which shows it.
 *
 * @example
 * const visits = readAllowed(ways.then((way) => way.appointment), () => list("task-visit-list"), []);
 */
export function readAllowed<Value>(
  allowed: boolean | Promise<boolean>,
  read: () => Promise<Value>,
  empty: Value,
): Promise<Value> {
  return handled(Promise.resolve(allowed).then((shown) => (shown ? read() : empty)));
}
