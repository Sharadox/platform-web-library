import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const MISSING = "0195f2a4-0000-7000-8000-000000000001";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let staff: TestPlatformCaller;
let worker: TestPlatformCaller;
let installer: TestPlatformCaller;
let maker: TestPlatformCaller;
let client: TestPlatformCaller;
let job: TestAcceptedJob;
let cutting: string;
let sewing: string;
let linenId: string;
let velvetId: string;
let shelfId: string;
let lineId: string;

/** An agent's call: POST with its JSON, the answer's status and body. */
const call = async (caller: TestPlatformCaller, path: string, input: object = {}) => {
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};
const result = async (caller: TestPlatformCaller, path: string, input: object = {}) => {
  const answer = await call(caller, path, input);
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body.result;
};

beforeAll(async () => {
  // The example's Roles, and one keeping the stock and its orders.
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [
      ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
      // The owner's manufacturer: open jobs and arrivals, nothing else of stock.
      {
        identifier: "maker",
        actions: { "assigned-task": ["read", "write"], "open-job": ["read"], "stock-arrival": ["create", "read"] },
      },
      {
        identifier: "storekeeper",
        actions: {
          stock: ["create", "read", "write", "delete"],
          "supplier-order": ["create", "read", "write", "delete"],
          supplier: ["create", "read", "write", "delete"],
          price: ["read"],
        },
      },
    ],
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" } as const;
  staff = await test_.createCaller("ana", { roles: ["administration", "storekeeper"], ...agent });
  worker = await test_.createCaller("rita", { roles: ["workshop"], ...agent });
  installer = await test_.createCaller("ivo", { roles: ["installer"], ...agent });
  maker = await test_.createCaller("nilson", { roles: ["maker"], ...agent });
  client = await test_.createCaller("eva", agent);
  job = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "curtain", quantity: 2, unitAmount: 10_000 },
  ]);
  const tasks = await result(staff, "/api/task/list", { jobId: job.jobId });
  const types = await test_.server.database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const typed = (identifier: string) =>
    tasks.items.find(
      (task: { taskTypeId: string }) => task.taskTypeId === types.find((type) => type.identifier === identifier)!.id,
    ).id as string;
  cutting = typed("cutting");
  sewing = typed("sewing");
  // The stock, as an agent of the stock's staff makes it.
  ({ id: linenId } = await result(staff, "/api/stock-item/create", { name: "Linen", sku: "LIN-NAT", unit: "meter" }));
  ({ id: velvetId } = await result(staff, "/api/stock-item/create", { name: "Velvet", sku: "VEL-EM", unit: "meter" }));
  const { items: shelves } = await result(staff, "/api/storage-location/list");
  shelfId = shelves.find((shelf: { code: string }) => shelf.code === "A-01").id;
  await result(staff, "/api/stock-movement/create", {
    kind: "adjustment",
    stockItemId: linenId,
    storageLocationId: shelfId,
    counted: 10,
    reason: "Count",
  });
  const { partyId: supplierPartyId } = await result(staff, "/api/party/create", {
    name: "Tecidos Lda",
    kind: "company",
    roles: ["supplier"],
  });
  const order = await result(staff, "/api/supplier-order/create", {
    supplierPartyId,
    expectedOn: "2027-02-01",
    lines: [{ stockItemId: velvetId, quantity: 6, unitCostAmount: 1_500 }],
    place: true,
  });
  lineId = order.lines[0].id;
});
afterAll(() => test_.close());

test("adds a task's materials from stock or bought for it, and lists them with their state and place", async () => {
  const fromStock = await result(staff, "/api/task/material-add", {
    taskId: cutting,
    stockItemId: linenId,
    quantity: 4,
  });
  expect(fromStock).toEqual({ taskMaterialId: expect.any(String) });
  const bought = await result(staff, "/api/task/material-add", {
    taskId: sewing,
    stockItemId: velvetId,
    quantity: 6,
    supplierOrderLineId: lineId,
  });
  const listed = await result(staff, "/api/task/material-list", { taskId: cutting });
  expect(listed).toEqual({
    items: [
      {
        id: fromStock.taskMaterialId,
        taskId: cutting,
        itemId: job.itemIds[0],
        jobId: job.jobId,
        stockItemId: linenId,
        name: "Linen",
        sku: "LIN-NAT",
        unit: "meter",
        quantity: 4,
        supplierOrderLineId: null,
        state: "in-stock",
        expectedOn: null,
        places: [expect.objectContaining({ storageLocationId: shelfId, code: "A-01", quantity: 10 })],
      },
    ],
    nextCursor: null,
  });
  const ofJob = await result(staff, "/api/task/material-list", { jobId: job.jobId });
  expect(ofJob.items.map((material: { id: string }) => material.id)).toEqual([
    fromStock.taskMaterialId,
    bought.taskMaterialId,
  ]);
  const ofItem = await result(staff, "/api/task/material-list", { itemId: job.itemIds[0] });
  expect(ofItem.items).toHaveLength(2);
  expect(ofJob.items[1]).toMatchObject({
    supplierOrderLineId: lineId,
    state: "pending",
    expectedOn: "2027-02-01",
    places: [],
  });
  // Bought for the item: the item's supplier lines name it, with its cost for staff.
  const lines = await result(staff, "/api/item/supplier-line-list", { itemId: job.itemIds[0] });
  expect(lines.items).toEqual([
    expect.objectContaining({ id: lineId, state: "pending", unitCost: { amount: 1_500, currency: "EUR" } }),
  ]);
  // The goods arrive in two goes.
  await result(staff, "/api/supplier-order/arrival-record", {
    supplierOrderLineId: lineId,
    quantity: 2,
    storageLocationId: shelfId,
  });
  expect((await result(staff, "/api/task/material-list", { taskId: sewing })).items[0].state).toBe("partly-arrived");
  await result(staff, "/api/supplier-order/arrival-record", {
    supplierOrderLineId: lineId,
    quantity: 4,
    storageLocationId: shelfId,
  });
  expect((await result(staff, "/api/task/material-list", { taskId: sewing })).items[0]).toMatchObject({
    state: "arrived",
    places: [expect.objectContaining({ code: "A-01", quantity: 6 })],
  });
  // Too much from stock is short; other items' reservations count against it.
  const short = await result(staff, "/api/task/material-add", { taskId: cutting, stockItemId: linenId, quantity: 11 });
  const material = async () =>
    (await result(staff, "/api/task/material-list", { taskId: cutting })).items.find(
      (row: { id: string }) => row.id === short.taskMaterialId,
    );
  expect((await material()).state).toBe("short");
  await result(staff, "/api/task/material-remove", { taskMaterialId: short.taskMaterialId });
  expect(await material()).toBeUndefined();
});

test("refuses a material of no task, stock item or supplier line, a quantity not above zero, and a missing one", async () => {
  const add = (input: object) =>
    call(staff, "/api/task/material-add", { taskId: cutting, stockItemId: linenId, quantity: 1, ...input });
  expect(await add({ taskId: MISSING })).toMatchObject({ status: 409, body: { refused: "task-missing" } });
  expect(await add({ stockItemId: MISSING })).toMatchObject({ status: 409, body: { refused: "stock-item-missing" } });
  expect(await add({ supplierOrderLineId: MISSING })).toMatchObject({
    status: 409,
    body: { refused: "supplier-order-line-missing" },
  });
  // The line orders velvet, not linen.
  expect(await add({ supplierOrderLineId: lineId })).toMatchObject({
    status: 409,
    body: { refused: "supplier-order-line-other" },
  });
  expect(await add({ quantity: 0 })).toMatchObject({ status: 400, body: { refused: "input" } });
  expect(await call(staff, "/api/task/material-remove", { taskMaterialId: MISSING })).toMatchObject({
    status: 409,
    body: { refused: "task-material-missing" },
  });
  expect(await call(staff, "/api/task/material-list", {})).toMatchObject({ status: 400, body: { refused: "input" } });
});

test("the workshop reads the materials of its tasks and open jobs, never changes them; a client reads none", async () => {
  expect(await call(worker, "/api/task/material-list", { taskId: cutting })).toMatchObject({ status: 200 });
  // A job's or an item's materials: the open jobs' reader only (the tasks one works on name a task).
  expect(await call(worker, "/api/task/material-list", { jobId: job.jobId })).toMatchObject({ status: 403 });
  expect(await call(maker, "/api/task/material-list", { jobId: job.jobId })).toMatchObject({ status: 200 });
  expect(await call(maker, "/api/task/material-list", { itemId: job.itemIds[0] })).toMatchObject({ status: 200 });
  // Beyond arrivals, the manufacturer sees nothing of stock: neither reservations nor supplier lines.
  expect(await call(maker, "/api/item/reservation-list", { itemId: job.itemIds[0] })).toMatchObject({ status: 403 });
  expect(await call(maker, "/api/item/supplier-line-list", { itemId: job.itemIds[0] })).toMatchObject({
    status: 403,
  });
  expect(
    await call(worker, "/api/task/material-add", { taskId: cutting, stockItemId: linenId, quantity: 1 }),
  ).toMatchObject({ status: 403 });
  expect(await call(client, "/api/task/material-list", { jobId: job.jobId })).toMatchObject({ status: 403 });
  // An installer performs neither task, and has no open-job reading.
  expect(await call(installer, "/api/task/material-list", { taskId: cutting })).toMatchObject({ status: 403 });
  // The supplier lines carry costs: staff of supplier orders only.
  expect(await call(worker, "/api/item/supplier-line-list", { itemId: job.itemIds[0] })).toMatchObject({
    status: 403,
  });
});

test("sets stock aside for an item and lists the item's reservations, released ones too", async () => {
  const reserved = await result(staff, "/api/item/reservation-create", {
    itemId: job.itemIds[0],
    stockItemId: linenId,
    quantity: 3,
  });
  expect(reserved).toMatchObject({ id: expect.any(String), stockItemId: linenId, quantity: 3, released: false });
  const list = () => result(staff, "/api/item/reservation-list", { itemId: job.itemIds[0] });
  // The velvet bought for its sewing was set aside as it arrived (2 m, then 4 m), before this.
  expect((await list()).items).toEqual([
    expect.objectContaining({ name: "Velvet", quantity: 2, released: false }),
    expect.objectContaining({ name: "Velvet", quantity: 4, released: false }),
    expect.objectContaining({ id: reserved.id, name: "Linen", sku: "LIN-NAT", unit: "meter", released: false }),
  ]);
  // The item's own reservation never makes its own material short; another item's does.
  const other = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  expect((await result(staff, "/api/task/material-list", { jobId: other.jobId })).items).toEqual([]);
  await result(staff, "/api/item/reservation-create", { itemId: other.itemIds[0], stockItemId: linenId, quantity: 7 });
  expect((await result(staff, "/api/task/material-list", { taskId: cutting })).items[0].state).toBe("short");
  await result(staff, "/api/stock-reservation/release", { stockReservationId: reserved.id });
  expect((await list()).items.find(({ id }: { id: string }) => id === reserved.id).released).toBe(true);
  expect(await call(worker, "/api/item/reservation-list", { itemId: job.itemIds[0] })).toMatchObject({ status: 200 });
  expect(
    await call(worker, "/api/item/reservation-create", { itemId: job.itemIds[0], stockItemId: linenId, quantity: 1 }),
  ).toMatchObject({ status: 403 });
  expect(
    await call(staff, "/api/item/reservation-create", { itemId: MISSING, stockItemId: linenId, quantity: 1 }),
  ).toMatchObject({ status: 409, body: { refused: "item-missing" } });
  expect(
    await call(staff, "/api/item/reservation-create", { itemId: job.itemIds[0], stockItemId: MISSING, quantity: 1 }),
  ).toMatchObject({ status: 409, body: { refused: "stock-item-missing" } });
});

test("lists the item types' usual materials, each with its catalogue item once one has the SKU", async () => {
  const listed = await result(staff, "/api/item-type/material-list");
  expect(listed).toEqual({
    items: [
      {
        itemTypeId: expect.any(String),
        itemType: "curtain",
        position: 0,
        required: true,
        sku: "LIN-NAT",
        stockItemId: linenId,
      },
    ],
    nextCursor: null,
  });
  expect(await call(worker, "/api/item-type/material-list")).toMatchObject({ status: 403 });
});

test("a job task's material bought for it names no item, and an item without reservations lists none", async () => {
  const types = await test_.server.database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const { taskId } = await result(staff, "/api/task/create", {
    jobId: job.jobId,
    taskTypeId: types.find((type) => type.identifier === "installation")!.id,
  });
  await result(staff, "/api/task/material-add", {
    taskId,
    stockItemId: velvetId,
    quantity: 1,
    supplierOrderLineId: lineId,
  });
  expect((await result(staff, "/api/task/material-list", { taskId })).items).toEqual([
    expect.objectContaining({ itemId: null, jobId: job.jobId, state: "arrived" }),
  ]);
  const fresh = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "cushion", quantity: 1, unitAmount: 5_000 },
  ]);
  expect((await result(staff, "/api/item/reservation-list", { itemId: fresh.itemIds[0] })).items).toEqual([]);
});
