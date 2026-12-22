import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createMoney } from "@sharadox/money-web-library/money";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { seedPreviewStaff } from "@sharadox/platform-web-library/preview-staff-seed";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
let server: PlatformServer;

/** Every staff member: its name, its Account's Identifier, its work types and its hourly costs. */
const read = async () => {
  const { database } = subject.platform;
  const { rows } = await sql<{ name: string; account: string | null; work_types: string[]; costs: string[] }>`
    select s.name,
      (select a.account_id::text from staff_member_account a where a.staff_member_id = s.id) as account,
      array(select w.identifier from work_type_staff_member l join work_type w on w.id = l.work_type_id
        where l.staff_member_id = s.id order by w.identifier) as work_types,
      array(select c.amount || ' from ' || c.effective_from from staff_member_hourly_cost c
        where c.staff_member_id = s.id) as costs
    from staff_member s order by s.name`.execute(database);
  return rows;
};
const account = (identifier: string) =>
  onAccountPath(
    subject.platform.database,
    async (database) => (await createTestAccount(database, identifier)).accountId,
  );

beforeAll(async () => {
  subject = await createTestPlatformServer();
  server = {
    ...subject.server,
    now: () => new Date("2027-01-04T10:00:00Z"),
    configuration: {
      ...EXAMPLE_PLATFORM_CONFIGURATION,
      previewStaff: [
        { email: "nilson@example.com", workTypes: ["sewing", "installation"], hourlyCost: createMoney(1500, "EUR") },
        { email: "Micael@Example.com", workTypes: [] },
        { email: "nobody@example.com", workTypes: ["sewing"] },
      ],
    },
  };
});
afterAll(() => subject.close());

test("makes nothing for an Email no account has yet", async () => {
  expect(await seedPreviewStaff(server)).toBe(0);
  expect(await read()).toEqual([]);
});

test("makes each account's staff member with its Name, linked, with its work types and hourly cost from today", async () => {
  const nilson = await account("nilson");
  const micael = await account("micael");
  expect(await seedPreviewStaff(server)).toBe(2);
  expect(await read()).toEqual([
    { name: "micael", account: micael, work_types: [], costs: [] },
    { name: "nilson", account: nilson, work_types: ["installation", "sewing"], costs: ["1500 from 2027-01-04"] },
  ]);
});

test("again, or once staff changed a staff member, changes nothing", async () => {
  const { database } = subject.platform;
  await database.deleteFrom("work_type_staff_member").execute();
  expect(await seedPreviewStaff(server)).toBe(0);
  expect((await read()).map((member) => member.work_types)).toEqual([[], []]);
});

test("on production, or with no preview staff, makes no staff member", async () => {
  await account("nobody");
  const production = {
    ...server,
    account: { ...server.account, application: { identifier: "example", branch: "index" } },
  };
  expect(await seedPreviewStaff(production)).toBe(0);
  expect(await read()).toHaveLength(2);
  expect(
    await seedPreviewStaff({
      ...server,
      configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, previewStaff: undefined },
    }),
  ).toBe(0);
  expect(await read()).toHaveLength(2);
});
