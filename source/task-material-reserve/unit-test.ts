import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let staff: TestPlatformCaller;

const result = async (path: string, input: object = {}) => {
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${staff.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  const body = await response.json();
  expect(response.status, JSON.stringify(body)).toBe(200);
  return body.result;
};

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [
      ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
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
  staff = await test_.createCaller("ana", {
    roles: ["administration", "storekeeper"],
    type: "artificial-intelligence",
  });
});
afterAll(() => test_.close());

test("an arrival for a needed stock item reserves it for the items whose tasks need it, never more than is free", async () => {
  const [first, second] = await Promise.all([
    createTestAcceptedJob({ server: test_.server } as never, [{ itemType: "cushion", quantity: 1, unitAmount: 5_000 }]),
    createTestAcceptedJob({ server: test_.server } as never, [{ itemType: "cushion", quantity: 1, unitAmount: 5_000 }]),
  ]);
  const taskOf = async (jobId: string) => (await result("/api/task/list", { jobId })).items[0].id as string;
  const { id: foamId } = await result("/api/stock-item/create", { name: "Foam", sku: "FOAM-25", unit: "piece" });
  // The first item's task needs 4, bought on an order; the second's 3, from stock.
  const { partyId: supplierPartyId } = await result("/api/party/create", {
    name: "Espumas Lda",
    kind: "company",
    roles: ["supplier"],
  });
  const order = await result("/api/supplier-order/create", {
    supplierPartyId,
    lines: [{ stockItemId: foamId, quantity: 10, unitCostAmount: 900 }],
    place: true,
  });
  await result("/api/task/material-add", {
    taskId: await taskOf(first!.jobId),
    stockItemId: foamId,
    quantity: 4,
    supplierOrderLineId: order.lines[0].id,
  });
  await result("/api/task/material-add", { taskId: await taskOf(second!.jobId), stockItemId: foamId, quantity: 3 });
  const { items: shelves } = await result("/api/storage-location/list");
  const arrive = (quantity: number) =>
    result("/api/supplier-order/arrival-record", {
      supplierOrderLineId: order.lines[0].id,
      quantity,
      storageLocationId: shelves[0].id,
    });
  const level = async () => (await result("/api/stock-item/read", { stockItemId: foamId })).level;
  const reserved = async (itemId: string) =>
    (await result("/api/item/reservation-list", { itemId })).items
      .filter((reservation: { released: boolean }) => !reservation.released)
      .reduce((sum: number, reservation: { quantity: number }) => sum + reservation.quantity, 0);

  // 2 arrive: all of it set aside for the first need, the oldest; nothing more than is on hand.
  await arrive(2);
  expect(await level()).toMatchObject({ onHand: 2, reserved: 2, free: 0 });
  expect(await reserved(first!.itemIds[0]!)).toBe(2);
  // 8 more: the first need is topped up to 4, the second gets its 3, and the rest stays free.
  await arrive(8);
  expect(await level()).toMatchObject({ onHand: 10, reserved: 7, free: 3 });
  expect(await reserved(first!.itemIds[0]!)).toBe(4);
  expect(await reserved(second!.itemIds[0]!)).toBe(3);
  // Their materials are there: neither shows as short.
  const states = await result("/api/task/material-list", { jobId: second!.jobId });
  expect(states.items[0].state).toBe("in-stock");
});
