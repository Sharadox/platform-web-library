import { expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";

test("reads today in the company's time zone, on the server's clock or the real one", () => {
  const configuration = EXAMPLE_PLATFORM_CONFIGURATION;
  expect(readPlatformToday({ configuration, now: () => new Date("2027-07-04T23:30:00Z") })).toBe("2027-07-05");
  expect(readPlatformToday({ configuration })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
