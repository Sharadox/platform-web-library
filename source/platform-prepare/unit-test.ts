import { afterAll, beforeAll, expect, test } from "vitest";
import { sql, type Kysely } from "kysely";
import { listAccountRoles, listApplicationRoles } from "@sharadox/account-web-library/role";
import { decryptEmailAddress, emailAddressIndex } from "@sharadox/account-web-library/email-address-field";
import { readAccountApplicationEntry } from "@sharadox/account-web-library/application-entry-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createVehicle } from "@sharadox/schedule-web-library/vehicle-create";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;

/** Every table of the platform's and the account system's schemas: its rows, and how many were ever updated. */
async function snapshot<Schema>(database: Kysely<Schema>): Promise<Record<string, [number, number]>> {
  const { rows: tables } = await sql<{ name: string; audited: boolean }>`
    select table_schema || '.' || table_name as name,
      exists (select 1 from information_schema.columns c where c.table_schema = t.table_schema
        and c.table_name = t.table_name and c.column_name = 'last_updated_at') as audited
    from information_schema.tables t
    where table_schema in ('platform', 'account') and table_type = 'BASE TABLE' order by 1`.execute(database);
  const counts: Record<string, [number, number]> = {};
  for (const table of tables) {
    const updated = table.audited ? sql`count(last_updated_at)` : sql`0`;
    const { rows } = await sql<{ rows: number; updated: number }>`
      select count(*)::integer as rows, ${updated}::integer as updated from ${sql.table(table.name)}`.execute(database);
    counts[table.name] = [rows[0]!.rows, rows[0]!.updated];
  }
  return counts;
}

const accountRoles = (accountId: string) =>
  onAccountPath(subject.platform.database, (database) => listAccountRoles(database, { accountId }));
const accountIdOf = async (email: string) => {
  const index = await emailAddressIndex(subject.server.account.keyring, email);
  return onAccountPath(subject.platform.database, (database) =>
    database
      .selectFrom("email")
      .innerJoin("account_contact", "account_contact.contact_id", "email.contact_id")
      .select("account_contact.account_id")
      .where("email.address_index", "=", index)
      .executeTakeFirst(),
  );
};

beforeAll(async () => {
  subject = await createTestPlatformServer();
});
afterAll(() => subject.close());

test("sets the platform up in the account system: its Application, Actions, Roles and the owner's Roles", async () => {
  const prepared = await preparePlatform(subject.server);
  const roles = await onAccountPath(subject.platform.database, (database) =>
    listApplicationRoles(database, { applicationId: prepared.applicationId }),
  );
  expect(roles.items.map((role) => role.identifier).sort()).toEqual([
    "administration",
    "example-platform-ban",
    "example-platform-index",
    "installer",
    "workshop",
  ]);
  expect(roles.items.find((role) => role.identifier === "example-platform-index")!.actions).toEqual(
    expect.arrayContaining([{ actionIdentifier: "own-work", way: "read", effect: "permission" }]),
  );
  expect(prepared.ownerAccountId).toBe(subject.ownerAccountId);
  expect((await accountRoles(subject.ownerAccountId)).items).toContainEqual({
    applicationIdentifier: "example-platform",
    roleIdentifier: "administration",
  });
  expect(Object.keys(prepared.roleIds).sort()).toEqual([
    "administration",
    "example-platform-index",
    "installer",
    "workshop",
  ]);
  const links = await subject.platform.database.selectFrom("role_link").select(["identifier", "role_id"]).execute();
  expect(Object.fromEntries(links.map((link) => [link.identifier, link.role_id]))).toEqual(prepared.roleIds);
});

test("writes the company's configuration: work, work types, warehouses, vehicles, the payment schedule and the terms", async () => {
  const { database } = subject.platform;
  const workTypes = await database
    .selectFrom("work_type")
    .innerJoin("work_type_task_type", "work_type_task_type.work_type_id", "work_type.id")
    .innerJoin("task_type", "task_type.id", "work_type_task_type.task_type_id")
    .select(["work_type.identifier as workType", "task_type.identifier as taskType"])
    .orderBy("work_type.identifier")
    .orderBy("task_type.identifier")
    .execute();
  expect(workTypes).toEqual([
    { workType: "installation", taskType: "installation" },
    { workType: "sewing", taskType: "cutting" },
    { workType: "sewing", taskType: "sewing" },
  ]);
  expect(await database.selectFrom("task_type").select("identifier").orderBy("identifier").execute()).toEqual([
    { identifier: "cutting" },
    { identifier: "installation" },
    { identifier: "sewing" },
  ]);
  expect(await database.selectFrom("storage_location").select("code").orderBy("code").execute()).toEqual([
    { code: "A-01" },
    { code: "A-02" },
    { code: "F-01" },
  ]);
  expect(await database.selectFrom("vehicle").select(["plate", "name"]).orderBy("plate").execute()).toEqual([
    { plate: "AA-00-BB", name: "Big Van" },
  ]);
  expect(await database.selectFrom("payment_schedule_step").select("key").orderBy("position").execute()).toEqual([
    { key: "deposit" },
    { key: "remaining" },
  ]);
  expect(
    await database
      .selectFrom("terms_version")
      .select(["identifier", "locale_identifier"])
      .orderBy("locale_identifier")
      .execute(),
  ).toEqual([
    { identifier: "2026-12-placeholder", locale_identifier: "en" },
    { identifier: "2026-12-placeholder", locale_identifier: "pt" },
  ]);
});

test("off production, makes the preview accounts with their Roles and a small seed", async () => {
  const workshop = await accountIdOf("administration+workshop@sharadox.com");
  expect((await accountRoles(workshop!.account_id)).items).toContainEqual({
    applicationIdentifier: "example-platform",
    roleIdentifier: "workshop",
  });
  const parties = await subject.platform.database.selectFrom("party").select("name").orderBy("name").execute();
  expect(parties.length).toBeGreaterThanOrEqual(3);
  expect(await subject.platform.database.selectFrom("referral_code").select("code").execute()).toHaveLength(1);
  expect(await subject.platform.database.selectFrom("job").select("title").execute()).toHaveLength(1);
  // The preview account is a staff member too, linked, with its work type.
  const staff = await subject.platform.database
    .selectFrom("staff_member_account")
    .innerJoin(
      "work_type_staff_member",
      "work_type_staff_member.staff_member_id",
      "staff_member_account.staff_member_id",
    )
    .innerJoin("work_type", "work_type.id", "work_type_staff_member.work_type_id")
    .select("work_type.identifier")
    .where("staff_member_account.account_id", "=", workshop!.account_id)
    .execute();
  expect(staff).toEqual([{ identifier: "sewing" }]);
});

test("running it again changes nothing", async () => {
  const before = await snapshot(subject.platform.database);
  const prepared = await preparePlatform(subject.server);
  expect(await snapshot(subject.platform.database)).toEqual(before);
  expect(prepared.seeded).toBe(false);
});

test("refuses a configuration that can't work, before writing anything", async () => {
  const before = await snapshot(subject.platform.database);
  await expect(
    preparePlatform({
      ...subject.server,
      configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, ownerRoles: ["boss"] },
    }),
  ).rejects.toThrow('ownerRoles names "boss"');
  expect(await snapshot(subject.platform.database)).toEqual(before);
});

test("writes nothing when the account system refuses (the parent Application is not set up)", async () => {
  const before = await snapshot(subject.platform.database);
  const configuration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    application: { identifier: "other-platform", parentIdentifier: "nowhere", rolePrefix: "other-platform" },
    taxRates: [...EXAMPLE_PLATFORM_CONFIGURATION.taxRates, { identifier: "zero", basisPoints: 0 }],
  };
  await expect(preparePlatform({ ...subject.server, configuration })).rejects.toThrow('"nowhere" is not set up');
  expect(await snapshot(subject.platform.database)).toEqual(before);
});

test("on production, makes no preview account and no seed", async () => {
  const production = await createTestPlatformServer();
  const platformServer = {
    ...production.server,
    account: { ...production.server.account, application: { identifier: "example", branch: "index" } },
    configuration: {
      ...EXAMPLE_PLATFORM_CONFIGURATION,
      previewAccounts: undefined,
      previewStaff: undefined,
      workTypes: undefined,
      vehicles: undefined,
    },
  };
  // A fleet the configuration doesn't declare is staff's own: preparing never touches it.
  await createVehicle(production.platform.database, { name: "Small Van", plate: "CC-11-DD" });
  const prepared = await preparePlatform(platformServer);
  expect(prepared.seeded).toBe(false);
  expect(await production.platform.database.selectFrom("party").select("id").execute()).toEqual([]);
  const stored = await onAccountPath(production.platform.database, (database) =>
    database.selectFrom("email").select("address_ciphertext").execute(),
  );
  const addresses = await Promise.all(
    stored.map((row) => decryptEmailAddress(production.server.account.keyring, row.address_ciphertext)),
  );
  expect(addresses.filter((address) => address.startsWith("administration+"))).toEqual([]);
  // The example's van (from the test server's own preparing) and staff's are both kept.
  expect(await production.platform.database.selectFrom("vehicle").select("plate").orderBy("plate").execute()).toEqual([
    { plate: "AA-00-BB" },
    { plate: "CC-11-DD" },
  ]);
  await production.close();
});

test("carries a running count on from the company's own, once", async () => {
  const running = { prefix: "", yearly: false, digits: 1 };
  const configuration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    quotation: {
      ...EXAMPLE_PLATFORM_CONFIGURATION.quotation,
      numbering: { job: running, quotation: running },
      continueFrom: { quotation: 53 },
    },
  };
  await preparePlatform({ ...subject.server, configuration });
  await preparePlatform({
    ...subject.server,
    configuration: { ...configuration, quotation: { ...configuration.quotation, continueFrom: { quotation: 99 } } },
  });
  expect(
    await subject.platform.database
      .selectFrom("sequence")
      .select(["identifier", "last_value"])
      .where("identifier", "=", "quotation")
      .execute(),
  ).toEqual([{ identifier: "quotation", last_value: 53 }]);
});

test("keeps a closed Application closed: preparing again, as every deploy does, never opens it", async () => {
  const closed = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    application: { ...EXAMPLE_PLATFORM_CONFIGURATION.application, closed: true },
  });
  const closedRows = () =>
    onAccountPath(closed.platform.database, (database) =>
      database
        .selectFrom("application_closed")
        .innerJoin("application", "application.id", "application_closed.application_id")
        .select("application.identifier")
        .execute(),
    );
  const prepared = await preparePlatform(closed.server);
  expect(await closedRows()).toEqual([{ identifier: "example-platform" }]);
  await preparePlatform(closed.server);
  expect(await closedRows()).toEqual([{ identifier: "example-platform" }]);
  const entry = await onAccountPath(closed.platform.database, (database) =>
    readAccountApplicationEntry(database, { accountId: closed.ownerAccountId, applicationId: prepared.applicationId }),
  );
  expect(entry).toBe("open");
  await closed.close();
});
