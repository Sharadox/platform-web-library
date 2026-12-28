import type { JobAddress } from "@sharadox/platform-web-library/job-summary/type";

/**
 * An address on one line.
 *
 * @example
 * writeJobAddress({ id, line1: "Rua Nova, 8", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" });
 * // "Rua Nova, 8, 8135-100 Almancil"
 */
export const writeJobAddress = (address: JobAddress) =>
  [address.line1, address.line2, `${address.postalCode} ${address.locality}`].filter(Boolean).join(", ");
