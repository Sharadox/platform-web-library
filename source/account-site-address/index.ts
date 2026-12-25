/** The host labels a platform's site may have: `application` (`application.<domain>`), or the older `platform`. */
const LABELS = ["application", "platform"];

/**
 * The account site's address beside the platform's on the same branch: the host's `application` label (or the older
 * `platform`) becomes `account` (`https://development.application.example.com` →
 * `https://development.account.example.com`); an address without one (a local server) stays as it is.
 *
 * @example
 * accountSiteAddress("https://application.luispiresdecor.com"); // "https://account.luispiresdecor.com"
 */
export function accountSiteAddress(origin: string): string {
  const address = new URL(origin);
  const labels = address.hostname.split(".");
  const index = labels.findIndex((label) => LABELS.includes(label));
  if (index === -1) return address.origin;
  labels[index] = "account";
  address.hostname = labels.join(".");
  return address.origin;
}
