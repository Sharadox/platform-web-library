import type { PlatformAddress } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * An address on one line, as documents write it: its lines, then the postal code and the locality, then its country
 * (ISO 3166-1) when it isn't `homeCountryCode` (the company's).
 *
 * @example
 * writeDocumentAddress({ line1: "Rua Nova 2", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" }, "PT");
 * // "Rua Nova 2, 8135-100 Almancil"
 */
export function writeDocumentAddress(address: PlatformAddress, homeCountryCode: string): string {
  return [
    address.line1,
    address.line2,
    `${address.postalCode} ${address.locality}`,
    address.countryCode === homeCountryCode ? undefined : address.countryCode,
  ]
    .filter(Boolean)
    .join(", ");
}
