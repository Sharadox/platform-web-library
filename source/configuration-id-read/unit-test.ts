import { afterAll, beforeAll, expect, test } from "vitest";
import { readConfigurationIds } from "@sharadox/platform-web-library/configuration-id-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("answers empty maps before anything is configured, then each row's id by its identifier", async () => {
  expect(await readConfigurationIds(platform.database)).toEqual({ taxRates: {}, taskTypes: {}, itemTypes: {} });
  const { id } = await platform.database
    .insertInto("task_type")
    .values({ identifier: "foam" })
    .returning("id")
    .executeTakeFirstOrThrow();
  expect((await readConfigurationIds(platform.database)).taskTypes).toEqual({ foam: id });
});
