/**
 * A read handed to a part of a page that may use it only later (once the account's ways are known), marked as handled
 * now: a refusal then waits for the section's boundary, which shows it, instead of being reported as unhandled. The
 * same promise comes back.
 *
 * @example
 * const orders = handled(screen.read("supplier-order-list", {}));
 */
export function handled<Value>(promise: Promise<Value>): Promise<Value> {
  promise.catch(() => {});
  return promise;
}
