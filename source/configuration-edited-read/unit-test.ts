import { afterAll, beforeAll, expect, test } from "vitest";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const first = "0193f0a0-0000-7000-8000-000000000001";

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("reads the ids of a table's rows changed in the Configuration area", async () => {
  expect(await readEditedRows(platform.database, "warehouse")).toEqual(new Set());
  await platform.database
    .insertInto("configuration_edited")
    .values([
      { table_name: "warehouse", row_id: first },
      { table_name: "item_type", row_id: first },
    ])
    .execute();
  expect(await readEditedRows(platform.database, "warehouse")).toEqual(new Set([first]));
});
