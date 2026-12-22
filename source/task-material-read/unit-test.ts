import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { readTaskMaterials } from "@sharadox/platform-web-library/task-material-read";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("reads nothing for no tasks or tasks that aren't there", async () => {
  expect(await readTaskMaterials(platform.database, [])).toEqual([]);
  expect(await readTaskMaterials(platform.database, ["0195f2a4-0000-7000-8000-000000000001"])).toEqual([]);
});
