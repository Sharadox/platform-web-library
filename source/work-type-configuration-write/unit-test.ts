import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { writeWorkTypes } from "@sharadox/platform-web-library/work-type-configuration-write";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
beforeAll(async () => {
  platform = await createTestPlatform();
  await platform.database
    .insertInto("task_type")
    .values([{ identifier: "foam" }, { identifier: "upholstery" }, { identifier: "sewing" }])
    .execute();
});
afterAll(() => platform.close());

const read = async () =>
  (
    await platform.database
      .selectFrom("work_type")
      .leftJoin("work_type_task_type", "work_type_task_type.work_type_id", "work_type.id")
      .leftJoin("task_type", "task_type.id", "work_type_task_type.task_type_id")
      .select(["work_type.identifier as workType", "task_type.identifier as taskType"])
      .orderBy("work_type.identifier")
      .orderBy("task_type.identifier")
      .execute()
  ).map(({ workType, taskType }) => `${workType}:${taskType ?? ""}`);

test("makes the work types exactly the configuration's, each grouping exactly its task types", async () => {
  await writeWorkTypes(platform.database, [
    { identifier: "upholstery", taskTypes: ["foam", "Upholstery"] },
    { identifier: "sewing", taskTypes: ["sewing"] },
  ]);
  expect(await read()).toEqual(["sewing:sewing", "upholstery:foam", "upholstery:upholstery"]);
  const { id } = await platform.database
    .selectFrom("work_type")
    .select("id")
    .where("identifier", "=", "upholstery")
    .executeTakeFirstOrThrow();
  await writeWorkTypes(platform.database, [
    { identifier: "upholstery", taskTypes: ["Upholstery"] },
    { identifier: "quality", taskTypes: [] },
  ]);
  expect(await read()).toEqual(["quality:", "upholstery:upholstery"]);
  // The same work type, kept: its staff members' links stay.
  expect(
    await platform.database.selectFrom("work_type").select("id").where("identifier", "=", "upholstery").execute(),
  ).toEqual([{ id }]);
  await writeWorkTypes(platform.database, []);
  expect(await read()).toEqual([]);
});

test("refuses a task type that isn't there, writing nothing", async () => {
  await writeWorkTypes(platform.database, [{ identifier: "sewing", taskTypes: ["sewing"] }]);
  await expect(writeWorkTypes(platform.database, [{ identifier: "carpentry", taskTypes: ["sawing"] }])).rejects.toThrow(
    'the work type "carpentry" names "sawing", which is not a task type',
  );
  expect(await read()).toEqual(["sewing:sewing"]);
});
