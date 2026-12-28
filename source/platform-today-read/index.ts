import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Today in the company's time zone (`yyyy-mm-dd`), on the server's clock.
 *
 * @example
 * readPlatformToday(server); // "2027-01-04"
 */
export function readPlatformToday({ configuration, now }: Pick<PlatformServer, "configuration" | "now">): string {
  return zonedParts(now?.() ?? new Date(), configuration.company.timeZone).date;
}
