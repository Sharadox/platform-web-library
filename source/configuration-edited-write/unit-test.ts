import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { readWorkConfiguration } from "@sharadox/work-web-library/work-configuration-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import { CONFIGURATION_EDITS } from "@sharadox/platform-web-library/configuration-edited-write";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { performPlatformOperation } from "@sharadox/platform-web-library/platform-screen";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let registry: PlatformRegistry;
let owner: Access;

beforeAll(async () => {
  // The example's office, also keeping the stock (its warehouses and locations).
  const [office, ...roles] = EXAMPLE_PLATFORM_CONFIGURATION.roles;
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [{ ...office!, actions: { ...office!.actions, stock: ["create", "read", "write", "delete"] } }, ...roles],
  });
  registry = createPlatformRegistry(test_.server, { roleIds: test_.roleIds });
  const caller = await test_.createCaller("office", { roles: ["administration"], authenticatedAt: new Date() });
  owner = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;
});
afterAll(() => test_.close());

const perform = (name: string, input: unknown) =>
  performPlatformOperation({ server: test_.server, registry, access: owner, name, input });
const idOf = async (table: "tax_rate" | "item_type" | "task_type", identifier: string) =>
  (
    await test_.platform.database
      .selectFrom(table)
      .select("id")
      .where("identifier", "=", identifier)
      .executeTakeFirstOrThrow()
  ).id;
const prepare = () =>
  preparePlatform({
    ...test_.server,
    account: { ...test_.platform.server, application: { ...test_.platform.server.application, branch: "index" } },
  });
const read = () => readWorkConfiguration(test_.platform.database, { currency: "EUR", roleIds: test_.roleIds });

test("the operations whose rows `preparePlatform` would otherwise overwrite", () => {
  expect([...CONFIGURATION_EDITS].sort()).toEqual([
    "configuration-update",
    "storage-location-create",
    "storage-location-update",
    "warehouse-create",
    "warehouse-update",
  ]);
});

test("a configuration change marks only the rows it changed or added as edited, so preparing again keeps them", async () => {
  const { taxRates, itemTypes } = await read();
  const changed = await perform("configuration-update", {
    taxRates: [...taxRates, { identifier: "intermediate-13", basisPoints: 1300 }],
    itemTypes: itemTypes.map((type) =>
      type.identifier === "curtain" ? { ...type, basePrice: { amount: 15_000, currency: "EUR" } } : type,
    ),
  });
  expect(changed).toEqual({ result: { kept: [] } });
  expect(await readEditedRows(test_.platform.database, "tax_rate")).toEqual(
    new Set([await idOf("tax_rate", "intermediate-13")]),
  );
  expect(await readEditedRows(test_.platform.database, "item_type")).toEqual(
    new Set([await idOf("item_type", "curtain")]),
  );
  expect(await readEditedRows(test_.platform.database, "task_type")).toEqual(new Set());
  await prepare();
  const after = await read();
  expect(after.taxRates.map(({ identifier }) => identifier)).toContain("intermediate-13");
  expect(after.itemTypes.find(({ identifier }) => identifier === "curtain")!.basePrice).toEqual({
    amount: 15_000,
    currency: "EUR",
  });
});

test("a task type and a job task changed, and the same change again, mark once", async () => {
  const { taskTypes, jobTasks } = await read();
  const input = {
    taskTypes: taskTypes.map((type) => (type.identifier === "sewing" ? { ...type, durationMinutes: 300 } : type)),
    jobTasks: jobTasks.map((task) => ({ ...task, optional: false })),
  };
  await perform("configuration-update", input);
  await perform("configuration-update", input);
  expect(await readEditedRows(test_.platform.database, "task_type")).toEqual(
    new Set([await idOf("task_type", "sewing")]),
  );
  expect((await readEditedRows(test_.platform.database, "job_task_template")).size).toBe(1);
});

test("a warehouse and a storage location made or changed here are marked edited; a refusal marks nothing", async () => {
  const made = (await perform("warehouse-create", { identifier: "showroom", locations: ["S-01"] })) as {
    result: { id: string; locations: { id: string }[] };
  };
  const location = (await perform("storage-location-create", { warehouseId: made.result.id, code: "S-02" })) as {
    result: { id: string };
  };
  expect(await readEditedRows(test_.platform.database, "warehouse")).toEqual(new Set([made.result.id]));
  expect(await readEditedRows(test_.platform.database, "storage_location")).toEqual(new Set([location.result.id]));
  expect(await perform("warehouse-create", { identifier: "showroom" })).toMatchObject({ reason: expect.any(String) });
  expect((await readEditedRows(test_.platform.database, "warehouse")).size).toBe(1);
  await prepare();
  const warehouses = await test_.platform.database.selectFrom("warehouse").select("identifier").execute();
  expect(warehouses.map(({ identifier }) => identifier).sort()).toEqual(["showroom", "workshop"]);
});

test("any other operation marks nothing", async () => {
  await perform("party-create", { name: "Eva", kind: "person" });
  const all = await test_.platform.database.selectFrom("configuration_edited").select("table_name").execute();
  expect(new Set(all.map(({ table_name }) => table_name))).toEqual(
    new Set(["tax_rate", "item_type", "task_type", "job_task_template", "warehouse", "storage_location"]),
  );
});
