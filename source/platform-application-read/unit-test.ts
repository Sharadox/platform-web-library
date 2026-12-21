import { afterAll, beforeAll, expect, test } from "vitest";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;

beforeAll(async () => {
  subject = await createTestPlatformServer();
});
afterAll(() => subject.close());

test("reads the platform's Application id once it is set up, and throws before", async () => {
  const configuration = subject.server.configuration;
  const elsewhere = {
    ...subject.server,
    configuration: { ...configuration, application: { ...configuration.application, identifier: "other-platform" } },
  };
  await expect(readPlatformApplicationId(elsewhere)).rejects.toThrow(
    'the platform\'s Application "other-platform" is not set up (preparePlatform)',
  );
  const { applicationId } = await preparePlatform(subject.server);
  expect(await readPlatformApplicationId(subject.server)).toBe(applicationId);
});
