import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createTestApplication } from "@sharadox/account-web-library/test-application";
import { findOrCreateRole } from "@sharadox/account-web-library/role";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createJob } from "@sharadox/work-web-library/job-create";
import { createItem } from "@sharadox/work-web-library/item-create";
import { readWorkConfiguration } from "@sharadox/work-web-library/work-configuration-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { writePlatformWorkConfiguration } from "@sharadox/platform-web-library/platform-work-configuration-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
let roleIds: Record<string, string>;
const configuration = EXAMPLE_PLATFORM_CONFIGURATION;
const read = () => readWorkConfiguration(platform.database, { currency: "EUR", roleIds });
const retired = () =>
  platform.database
    .selectFrom("configuration_retired")
    .select(["table_name", "row_id"])
    .orderBy("table_name")
    .execute();
const idOf = async (table: "item_type" | "task_type" | "tax_rate", identifier: string) =>
  (
    await platform.database
      .selectFrom(table)
      .select("id")
      .where("identifier", "=", identifier)
      .executeTakeFirstOrThrow()
  ).id;
const without = (changes: Partial<PlatformConfiguration>): PlatformConfiguration => ({ ...configuration, ...changes });

beforeAll(async () => {
  platform = await createTestPlatform();
  roleIds = await onAccountPath(platform.database, async (database) => {
    const owner = await createTestAccount(database, "owner");
    const applicationId = await createTestApplication(database, owner.accountId, "example-platform");
    const ids: Record<string, string> = {};
    for (const identifier of ["workshop", "installer", "administration"])
      ids[identifier] = await findOrCreateRole(database, { applicationId, identifier });
    return ids;
  });
});
afterAll(() => platform.close());

test("writes the work's part of the configuration; again, it changes nothing", async () => {
  await writePlatformWorkConfiguration(platform.database, configuration, roleIds);
  await writePlatformWorkConfiguration(platform.database, configuration, roleIds);
  const written = await read();
  expect(written.taxRates).toEqual(configuration.taxRates);
  expect(written.taskTypes.map((taskType) => taskType.identifier)).toEqual(["cutting", "sewing", "installation"]);
  expect(written.itemTypes.map((itemType) => itemType.identifier)).toEqual(["curtain", "cushion"]);
  expect(written.jobTasks).toEqual(configuration.jobTasks);
  expect(
    await platform.database.selectFrom("item_type").select("id").where("last_updated_at", "is not", null).execute(),
  ).toEqual([]);
});

test("marks retired what is left out but still used, until it is declared again", async () => {
  const { database } = platform;
  const client = await createParty(database, { name: "Ana Silva", kind: "person" });
  const { jobId } = await createJob(
    database,
    { clientPartyId: client, title: "Cushions" },
    {
      currency: "EUR",
      pricesIncludeTax: true,
      timeZone: "Europe/Lisbon",
      numbering: configuration.quotation.numbering,
    },
  );
  await createItem(database, { jobId, itemType: "cushion", description: "Blue", quantity: 2 });
  await writePlatformWorkConfiguration(
    database,
    without({ itemTypes: configuration.itemTypes.slice(0, 1), taxRates: configuration.taxRates.slice(0, 1) }),
    roleIds,
  );
  expect(await retired()).toEqual([{ table_name: "item_type", row_id: await idOf("item_type", "cushion") }]);
  expect(await database.selectFrom("tax_rate").select("identifier").execute()).toEqual([{ identifier: "standard-23" }]);
  await writePlatformWorkConfiguration(database, configuration, roleIds);
  expect(await retired()).toEqual([]);
});

test("keeps what staff edited as they left it, declared or not", async () => {
  const { database } = platform;
  const cutting = await idOf("task_type", "cutting");
  const curtain = await idOf("item_type", "curtain");
  await database.updateTable("task_type_duration").set({ minutes: 90 }).where("task_type_id", "=", cutting).execute();
  const template = await database
    .selectFrom("task_template")
    .select("id")
    .where("item_type_id", "=", curtain)
    .where("key", "=", "sewing")
    .executeTakeFirstOrThrow();
  await database.deleteFrom("task_template_dependency").where("task_template_id", "=", template.id).execute();
  await database
    .insertInto("configuration_edited")
    .values([
      { table_name: "task_type", row_id: cutting },
      { table_name: "task_template", row_id: template.id },
    ])
    .execute();
  await writePlatformWorkConfiguration(
    database,
    without({ taskTypes: configuration.taskTypes.filter((taskType) => taskType.identifier !== "cutting") }),
    roleIds,
  );
  const written = await read();
  expect(written.taskTypes.find((taskType) => taskType.identifier === "cutting")).toMatchObject({
    durationMinutes: 90,
  });
  expect(written.itemTypes.find((itemType) => itemType.identifier === "curtain")!.tasks).toEqual([
    { key: "cutting", taskType: "cutting" },
    { key: "sewing", taskType: "sewing" },
  ]);
  expect(await retired()).toEqual([]);
});

test("a Role staff gave a task type that the configuration doesn't name stays", async () => {
  const { database } = platform;
  const sewing = await idOf("task_type", "sewing");
  const other = await onAccountPath(database, async (account) => {
    const row = await account
      .selectFrom("application")
      .select("id")
      .where("identifier", "=", "example-platform")
      .executeTakeFirstOrThrow();
    return findOrCreateRole(account, { applicationId: row.id, identifier: "trainee" });
  });
  await database.insertInto("task_type_role").values({ task_type_id: sewing, role_id: other }).execute();
  await database.insertInto("configuration_edited").values({ table_name: "task_type", row_id: sewing }).execute();
  await writePlatformWorkConfiguration(database, configuration, roleIds);
  const roles = await database
    .selectFrom("task_type_role")
    .select("role_id")
    .where("task_type_id", "=", sewing)
    .execute();
  expect(roles.map((row) => row.role_id).sort()).toEqual([other, roleIds.workshop].sort());
});

test("keeps a job task staff edited", async () => {
  const { database } = platform;
  const installation = await database
    .selectFrom("job_task_template")
    .select("id")
    .where("key", "=", "installation")
    .executeTakeFirstOrThrow();
  await database.deleteFrom("job_task_template_optional").where("job_task_template_id", "=", installation.id).execute();
  await database
    .insertInto("configuration_edited")
    .values({ table_name: "job_task_template", row_id: installation.id })
    .execute();
  await writePlatformWorkConfiguration(database, configuration, roleIds);
  expect((await read()).jobTasks).toEqual([
    { key: "installation", taskType: "installation", after: "items-done", optional: false },
  ]);
});
