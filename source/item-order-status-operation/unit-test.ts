import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkAccountParty } from "@sharadox/platform-web-library/account-party-link";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let manager: TestPlatformCaller;
let manufacturer: TestPlatformCaller;
let client: TestPlatformCaller;
let stranger: TestPlatformCaller;
let jobId: string;
let otherJobId: string;
let itemIds: string[];

type Answer = { status: number; body: { result?: unknown; refused?: string; detail?: unknown } };
const call = async (caller: TestPlatformCaller, path: string, input: unknown = {}): Promise<Answer> => {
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
const result = async <Result>(caller: TestPlatformCaller, path: string, input: unknown = {}) => {
  const answer = await call(caller, path, input);
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body.result as Result;
};
type Order = { id: string; lines: { id: string }[] };

beforeAll(async () => {
  test_ = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" as const, authenticatedAt: new Date(Date.now() + 60_000) };
  manager = await test_.createCaller("vera", { ...agent, roles: ["manager"] });
  manufacturer = await test_.createCaller("nilson", { ...agent, roles: ["manufacturer"] });
  client = await test_.createCaller("eva", agent);
  stranger = await test_.createCaller("rui", agent);
  const job = await createTestAcceptedJob({ server: test_.server } as TestPlatformFlow, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  ({ jobId, itemIds } = job);
  await linkAccountParty(test_.server, client.accountId);
  const other = await createParty(test_.platform.database, { name: "Rita", kind: "person", roles: ["client"] });
  ({ jobId: otherJobId } = await result<{ jobId: string }>(manager, "/api/job/create", {
    clientPartyId: other,
    title: "Chair",
  }));
});
afterAll(() => test_.close());

test("tells the client which materials of each item are to order, ordered, arrived or canceled, with no cost", async () => {
  const database = test_.platform.database;
  const supplierPartyId = await createParty(database, { name: "Tecidos Lda", kind: "company", roles: ["supplier"] });
  const linen = await result<{ id: string }>(manager, "/api/stock-item/create", {
    name: "Linen",
    sku: "LIN-1",
    unit: "meter",
  });
  const rail = await result<{ id: string }>(manager, "/api/stock-item/create", {
    name: "Rail",
    sku: "RAI-1",
    unit: "piece",
  });
  const placed = await result<Order>(manager, "/api/supplier-order/create", {
    supplierPartyId,
    lines: [
      { stockItemId: linen.id, quantity: 10, unitCostAmount: 800 },
      { stockItemId: rail.id, quantity: 2, unitCostAmount: 1500 },
    ],
    place: true,
  });
  const draft = await result<Order>(manager, "/api/supplier-order/create", {
    supplierPartyId,
    lines: [{ stockItemId: rail.id, quantity: 1, unitCostAmount: 1500 }],
  });
  const canceled = await result<Order>(manager, "/api/supplier-order/create", {
    supplierPartyId,
    lines: [{ stockItemId: linen.id, quantity: 3, unitCostAmount: 800 }],
  });
  await result(manager, "/api/supplier-order/cancel", { supplierOrderId: canceled.id });
  const [first, second] = itemIds as [string, string];
  const [linenLine, railLine] = placed.lines as [{ id: string }, { id: string }];
  await database
    .insertInto("item_supplier_order_line")
    .values([
      { item_id: first, supplier_order_line_id: linenLine.id },
      { item_id: first, supplier_order_line_id: railLine.id },
      { item_id: second, supplier_order_line_id: draft.lines[0]!.id },
      { item_id: second, supplier_order_line_id: canceled.lines[0]!.id },
    ])
    .execute();
  // A task's material bought on the same line shows once.
  const task = await database
    .selectFrom("task_item")
    .select("task_id")
    .where("item_id", "=", first)
    .executeTakeFirstOrThrow();
  const { id: taskMaterialId } = await database
    .insertInto("task_material")
    .values({ task_id: task.task_id, stock_item_id: linen.id, quantity: 10 })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("task_material_line")
    .values({ task_material_id: taskMaterialId, supplier_order_line_id: linenLine.id })
    .execute();
  const { id: storageLocationId } = await database
    .selectFrom("storage_location")
    .select("id")
    .executeTakeFirstOrThrow();
  await result(manager, "/api/supplier-order/arrival-record", {
    supplierOrderLineId: linenLine.id,
    quantity: 10,
    storageLocationId,
  });
  await result(manager, "/api/supplier-order/arrival-record", {
    supplierOrderLineId: railLine.id,
    quantity: 1,
    storageLocationId,
  });
  const expected = {
    items: [
      {
        itemId: first,
        materials: [
          { name: "Linen", quantity: 10, arrived: 10, state: "arrived" },
          { name: "Rail", quantity: 2, arrived: 1, state: "ordered" },
        ],
      },
      {
        itemId: second,
        materials: [
          { name: "Rail", quantity: 1, arrived: 0, state: "to-order" },
          { name: "Linen", quantity: 3, arrived: 0, state: "canceled" },
        ],
      },
    ],
    nextCursor: null,
  };
  for (const caller of [client, manufacturer, manager])
    expect(await result(caller, "/api/item/order-status-list", { jobId })).toEqual(expected);
  // A job with nothing bought has no items here.
  expect(await result(manager, "/api/item/order-status-list", { jobId: otherJobId })).toEqual({
    items: [],
    nextCursor: null,
  });
});

test("refuses other people's jobs, closed ones to the workshop, and jobs that aren't there", async () => {
  expect((await call(stranger, "/api/item/order-status-list", { jobId })).status).toBe(403);
  expect((await call(client, "/api/item/order-status-list", { jobId: otherJobId })).status).toBe(403);
  expect((await call(manufacturer, "/api/item/order-status-list", { jobId: otherJobId })).status).toBe(403);
  const missing = "01900000-0000-7000-8000-000000000000";
  expect((await call(manager, "/api/item/order-status-list", { jobId: missing })).body).toEqual({
    refused: "job-missing",
    detail: { jobId: missing },
  });
});
