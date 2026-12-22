import { afterAll, beforeAll, expect, test } from "vitest";
import { nextNumber } from "@sharadox/work-web-library/number-next";
import { writeNumberingStart } from "@sharadox/platform-web-library/numbering-start-write";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const running = { prefix: "", yearly: false, digits: 1 };
const configuration: PlatformConfiguration = {
  ...EXAMPLE_PLATFORM_CONFIGURATION,
  quotation: {
    ...EXAMPLE_PLATFORM_CONFIGURATION.quotation,
    numbering: { job: running, quotation: running },
    continueFrom: { quotation: 53 },
  },
};
const next = (kind: string) =>
  nextNumber(platform.database, kind, running, { timeZone: "Europe/Lisbon", now: new Date("2027-01-04T10:00:00Z") });

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("a running count carries on from the company's own: the next quotation is 54, the first job 1", async () => {
  await writeNumberingStart(platform.database, configuration);
  expect(await next("quotation")).toBe("54");
  expect(await next("job")).toBe("1");
});

test("never moves a count that has started", async () => {
  await writeNumberingStart(platform.database, configuration);
  expect(await next("quotation")).toBe("55");
  await writeNumberingStart(platform.database, EXAMPLE_PLATFORM_CONFIGURATION);
  expect(await next("quotation")).toBe("56");
});
