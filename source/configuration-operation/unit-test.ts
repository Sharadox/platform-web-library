import { afterAll, beforeAll, expect, test } from "vitest";
import { createTermsVersion } from "@sharadox/work-web-library/terms-version-create";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let manager: TestPlatformCaller;
let staleManager: TestPlatformCaller;
let manufacturer: TestPlatformCaller;
let client: TestPlatformCaller;

const call = async (caller: TestPlatformCaller, path: string, input: unknown = {}) => {
  const response = await answerPlatformApi(
    new Request(`https://platform.example.com${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};

beforeAll(async () => {
  test_ = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const fresh = new Date(Date.now() + 60_000);
  const agent = { type: "artificial-intelligence" as const };
  manager = await test_.createCaller("vera", { ...agent, roles: ["manager"], authenticatedAt: fresh });
  staleManager = await test_.createCaller("vera-later", { ...agent, roles: ["manager"] });
  manufacturer = await test_.createCaller("nilson", { ...agent, roles: ["manufacturer"] });
  client = await test_.createCaller("eva", agent);
});
afterAll(() => test_.close());

test("reads the configuration with the ids of its tax rates, task types and item types", async () => {
  const { status, body } = await call(manager, "/api/configuration/read");
  expect(status).toBe(200);
  const rows = await test_.platform.database.selectFrom("item_type").select(["id", "identifier"]).execute();
  expect(body.result.ids.itemTypes).toEqual(Object.fromEntries(rows.map((row) => [row.identifier, row.id])));
  expect(Object.keys(body.result.ids.taskTypes)).toEqual(expect.arrayContaining(["cutting", "sewing"]));
  expect(Object.keys(body.result.ids.taxRates)).toEqual(["standard-23", "reduced-6"]);
  expect(body.result.itemTypes.length).toBe(rows.length);
});

test("reads the payment schedule, and replaces it with a fresh Authentication, keeping it from preparing", async () => {
  const read = await call(manager, "/api/payment-schedule/read");
  expect(read.body.result.items).toEqual([
    { key: "deposit", basisPoints: 5000, when: "acceptance", gate: "start", stepId: expect.any(String) },
    { key: "remaining", basisPoints: 5000, when: "before-delivery", gate: "delivery", stepId: expect.any(String) },
  ]);
  const steps = [
    { key: "deposit", basisPoints: 3000, when: "acceptance", gate: "start" },
    { key: "middle", basisPoints: 3000, when: "before-delivery" },
    { key: "remaining", basisPoints: 4000, when: "on-delivery", gate: "delivery" },
  ];
  expect(await call(manager, "/api/payment-schedule/update", { steps })).toEqual({
    status: 200,
    body: { result: null },
  });
  const after = (await call(manager, "/api/payment-schedule/read")).body.result.items;
  expect(after).toEqual(steps.map((step) => ({ ...step, stepId: expect.any(String) })));
  expect(after[0].stepId).toBe(read.body.result.items[0].stepId);
  // Preparing again (every deploy) leaves staff's schedule as it is.
  const { preparePlatform } = await import("@sharadox/platform-web-library/platform-prepare");
  await preparePlatform({
    ...test_.server,
    account: { ...test_.server.account, application: { ...test_.server.account.application, branch: "index" } },
  });
  const prepared = (await call(manager, "/api/payment-schedule/read")).body.result.items;
  expect(prepared.map((step: { key: string }) => step.key)).toEqual(["deposit", "middle", "remaining"]);
});

test("refuses a schedule that doesn't add up, repeats a key or gates twice", async () => {
  const update = (steps: unknown[]) => call(manager, "/api/payment-schedule/update", { steps });
  expect(await update([{ key: "all", basisPoints: 9000, when: "acceptance" }])).toEqual({
    status: 409,
    body: { refused: "payment-schedule-share", detail: { basisPoints: 9000 } },
  });
  expect(
    (
      await update([
        { key: "half", basisPoints: 5000, when: "acceptance" },
        { key: "half", basisPoints: 5000, when: "on-delivery" },
      ])
    ).body,
  ).toEqual({ refused: "payment-schedule-key-repeated", detail: { key: "half" } });
  expect(
    (
      await update([
        { key: "first", basisPoints: 5000, when: "acceptance", gate: "start" },
        { key: "second", basisPoints: 5000, when: "on-delivery", gate: "start" },
      ])
    ).body,
  ).toEqual({ refused: "payment-schedule-gate-repeated", detail: { gate: "start" } });
  expect((await update([])).status).toBe(400);
});

test("needs configuration:write with a fresh Authentication to change it, configuration:read to read", async () => {
  const steps = [{ key: "all", basisPoints: 10_000, when: "acceptance" }];
  expect((await call(staleManager, "/api/payment-schedule/update", { steps })).body).toEqual({
    refused: "authentication",
  });
  expect((await call(manufacturer, "/api/payment-schedule/read")).status).toBe(403);
  expect((await call(manufacturer, "/api/payment-schedule/update", { steps })).status).toBe(403);
  expect((await call(client, "/api/terms-version/list")).status).toBe(403);
  expect((await call(manufacturer, "/api/configuration/read")).status).toBe(403);
});

test("lists the terms versions, oldest first, or one language's", async () => {
  const database = test_.platform.database;
  const before = (await call(manager, "/api/terms-version/list")).body.result.items.length;
  const record = async (identifier: string, localeIdentifier: string) => {
    const server = { database, fileStorage: test_.server.files.fileStorage, branch: "development", area: "platform" };
    const { fileId } = await insertFile(server, { thing: "terms", contentType: "application/pdf", byteSize: 10 });
    await createTermsVersion(database, { identifier, localeIdentifier, sha256: "a".repeat(64), fileId });
  };
  await record("2027-01", "en");
  await record("2027-01", "pt");
  const all = (await call(manager, "/api/terms-version/list")).body.result.items;
  expect(all.length).toBe(before + 2);
  expect(all.at(-1)).toEqual({
    id: expect.any(String),
    identifier: "2027-01",
    localeIdentifier: "pt",
    sha256: "a".repeat(64),
    fileId: expect.any(String),
    createdAt: expect.any(String),
  });
  const portuguese = (await call(manager, "/api/terms-version/list", { localeIdentifier: "pt" })).body.result.items;
  expect(portuguese.every((version: { localeIdentifier: string }) => version.localeIdentifier === "pt")).toBe(true);
});

test("deletes a tax rate nothing uses, with a fresh Authentication, and refuses one in use, the default or an unknown one", async () => {
  const { database } = test_.platform;
  const remove = (caller: TestPlatformCaller, identifier: string) =>
    call(caller, "/api/tax-rate/delete", { identifier });
  const rate = await database
    .insertInto("tax_rate")
    .values({ identifier: "zero-0", basis_points: 0 })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.insertInto("configuration_edited").values({ table_name: "tax_rate", row_id: rate.id }).execute();
  // An item type naming it (as an item priced at it would): in use.
  const cushion = await database
    .updateTable("item_type")
    .set({ tax_rate_id: rate.id })
    .where("identifier", "=", "cushion")
    .returning(["id"])
    .executeTakeFirstOrThrow();
  expect(await remove(manager, "zero-0")).toEqual({
    status: 409,
    body: { refused: "tax-rate-in-use", detail: { identifier: "zero-0" } },
  });
  const standard = await database
    .selectFrom("tax_rate")
    .select("id")
    .where("identifier", "=", "standard-23")
    .executeTakeFirstOrThrow();
  await database.updateTable("item_type").set({ tax_rate_id: standard.id }).where("id", "=", cushion.id).execute();
  expect((await remove(manager, "standard-23")).body).toEqual({
    refused: "tax-rate-in-use",
    detail: { identifier: "standard-23" },
  });
  expect((await remove(manager, "nothing-9")).body).toEqual({
    refused: "tax-rate-unknown",
    detail: { identifier: "nothing-9" },
  });
  expect((await remove(staleManager, "zero-0")).body).toEqual({ refused: "authentication" });
  expect((await remove(manufacturer, "zero-0")).status).toBe(403);
  expect(await remove(manager, "zero-0")).toEqual({ status: 200, body: { result: null } });
  expect(await database.selectFrom("tax_rate").select("id").where("id", "=", rate.id).execute()).toEqual([]);
  expect(
    await database.selectFrom("configuration_edited").select("id").where("row_id", "=", rate.id).execute(),
  ).toEqual([]);
});
