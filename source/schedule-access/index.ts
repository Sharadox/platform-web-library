import type { ScreenWays } from "@sharadox/platform-web-library/screen-way-read/type";

/**
 * Which ways of the platform's Actions show each part of the Schedule area (any one is enough; the server still
 * refuses what an account may not do): the Calendar, To Schedule and Vehicles for `appointment:read`, changing visits
 * for `appointment:write`, Teams and Absences for `staff:read`.
 *
 * @example
 * const ways = readScreenWays(screen, SCHEDULE_ACCESS);
 */
export const SCHEDULE_ACCESS = {
  appointment: [{ action: "appointment", way: "read" }],
  change: [{ action: "appointment", way: "write" }],
  staff: [{ action: "staff", way: "read" }],
} as const satisfies ScreenWays<string>;
