/**
 * A read a page hands its sections, marked as handled: a refused one is said by the sections that read it (their
 * boundary), so it never reaches the server's log as an unhandled rejection too. The promise itself is given back,
 * its rejection unchanged.
 *
 * @example
 * const payments = handleRejection(screen.read("payment-list", {}).then((page) => page.items));
 */
export function handleRejection<Value>(read: Promise<Value>): Promise<Value> {
  read.catch(() => {});
  return read;
}
