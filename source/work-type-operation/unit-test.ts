import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { writeWorkTypes } from "@sharadox/platform-web-library/work-type-configuration-write";
import { createWorkTypeOperations } from "@sharadox/platform-web-library/work-type-operation";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

const MISSING = "0195f2a4-0000-7000-8000-000000000001";
const operations = createWorkTypeOperations();
let platform: TestPlatform;
let staffMemberId: string;

beforeAll(async () => {
  platform = await createTestPlatform();
  await platform.database
    .insertInto("task_type")
    .values([{ identifier: "foam" }, { identifier: "sewing" }])
    .execute();
  await writeWorkTypes(platform.database, [
    { identifier: "upholstery", taskTypes: ["foam"] },
    { identifier: "sewing", taskTypes: ["sewing", "foam"] },
  ]);
  ({ id: staffMemberId } = await platform.database
    .insertInto("staff_member")
    .values({ name: "Nilson" })
    .returning("id")
    .executeTakeFirstOrThrow());
});
afterAll(() => platform.close());

test("sets a staff member's work types, replacing the ones it had, and lists every work type", async () => {
  const set = operations["staff-work-type-set"];
  expect(set.input.parse({ staffMemberId, workTypes: ["upholstery"] })).toBeTruthy();
  expect(await set.run(platform.database, { staffMemberId, workTypes: ["Upholstery", "sewing", "sewing"] })).toBeNull();
  await set.run(platform.database, { staffMemberId, workTypes: ["upholstery"] });
  const listed = await operations["work-type-list"].run(platform.database);
  expect(operations["work-type-list"].output.parse(listed)).toEqual([
    { id: expect.any(String), identifier: "sewing", taskTypes: ["foam", "sewing"], staffMemberIds: [] },
    { id: expect.any(String), identifier: "upholstery", taskTypes: ["foam"], staffMemberIds: [staffMemberId] },
  ]);
  await set.run(platform.database, { staffMemberId, workTypes: [] });
  expect((await operations["work-type-list"].run(platform.database))[1]!.staffMemberIds).toEqual([]);
});

test("refuses a staff member or a work type that isn't there", async () => {
  const set = operations["staff-work-type-set"];
  await expect(set.run(platform.database, { staffMemberId: MISSING, workTypes: [] })).rejects.toMatchObject({
    reason: "staff-member-missing",
  });
  await expect(
    set.run(platform.database, { staffMemberId, workTypes: ["upholstery", "ironing"] }),
  ).rejects.toMatchObject({ reason: "work-type-unknown", detail: { workType: "ironing" } });
});
