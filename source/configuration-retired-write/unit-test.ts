import { afterAll, beforeAll, expect, test } from "vitest";
import { writeRetiredRows } from "@sharadox/platform-web-library/configuration-retired-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const first = "0193f0a0-0000-7000-8000-000000000001";
const second = "0193f0a0-0000-7000-8000-000000000002";
const retired = () =>
  platform.database
    .selectFrom("configuration_retired")
    .select(["table_name", "row_id"])
    .orderBy("table_name")
    .orderBy("row_id")
    .execute();

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("makes a table's retired rows exactly those given, leaving other tables' alone", async () => {
  await writeRetiredRows(platform.database, "item_type", [first, second]);
  await writeRetiredRows(platform.database, "task_type", [first]);
  await writeRetiredRows(platform.database, "item_type", [second]);
  expect(await retired()).toEqual([
    { table_name: "item_type", row_id: second },
    { table_name: "task_type", row_id: first },
  ]);
});

test("writing the same rows again changes nothing, and none clears the table's", async () => {
  await writeRetiredRows(platform.database, "item_type", [second]);
  expect(await retired()).toHaveLength(2);
  await writeRetiredRows(platform.database, "item_type", []);
  expect(await retired()).toEqual([{ table_name: "task_type", row_id: first }]);
});
