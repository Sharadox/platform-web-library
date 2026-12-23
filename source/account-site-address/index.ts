/**
 * The account site's address beside the platform's on the same branch: the host's `platform` label becomes
 * `account` (`https://development.platform.example.com` → `https://development.account.example.com`); an address
 * without one (a local server) stays as it is.
 *
 * @example
 * accountSiteAddress("https://platform.luispiresdecor.com"); // "https://account.luispiresdecor.com"
 */
export function accountSiteAddress(origin: string): string {
  const address = new URL(origin);
  const labels = address.hostname.split(".");
  const index = labels.indexOf("platform");
  if (index === -1) return address.origin;
  labels[index] = "account";
  address.hostname = labels.join(".");
  return address.origin;
}
