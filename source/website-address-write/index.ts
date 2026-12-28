/**
 * The address to link to for a site written as documents show it (`example.com` → `https://example.com`; an address
 * with its scheme stays).
 *
 * @example
 * writeWebsiteAddress(configuration.documents.website); // "https://luispiresdecor.com"
 */
export function writeWebsiteAddress(website: string): string {
  return /^https?:\/\//.test(website) ? website : `https://${website}`;
}
