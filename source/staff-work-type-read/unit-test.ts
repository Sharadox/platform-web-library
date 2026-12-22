import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccountWorkTypes } from "@sharadox/platform-web-library/staff-work-type-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
beforeAll(async () => {
  test_ = await createTestPlatformServer();
});
afterAll(() => test_.close());

test("reads the work types of the staff member an account is linked to; none for anyone else", async () => {
  const { database } = test_.platform;
  expect(await readAccountWorkTypes(database, test_.ownerAccountId)).toEqual([]);
  const { id: staffMemberId } = await database
    .insertInto("staff_member")
    .values({ name: "Nilson" })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("staff_member_account")
    .values({ staff_member_id: staffMemberId, account_id: test_.ownerAccountId })
    .execute();
  const { id: workTypeId } = await database
    .selectFrom("work_type")
    .select("id")
    .where("identifier", "=", "sewing")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("work_type_staff_member")
    .values({ staff_member_id: staffMemberId, work_type_id: workTypeId })
    .execute();
  expect(await readAccountWorkTypes(database, test_.ownerAccountId)).toEqual([workTypeId]);
});
