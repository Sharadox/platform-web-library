import { expect, test } from "vitest";
import { toOrderLines } from "@sharadox/platform-web-library/to-order-line";
import { ITEMS, SUPPLIER } from "../test-fixture/stock-fixture";

test("each item below its minimum, to order up to it from its cheapest supplier", () => {
  expect(toOrderLines(ITEMS)).toEqual([
    {
      stockItemId: ITEMS[0]!.id,
      name: ITEMS[0]!.name,
      sku: ITEMS[0]!.sku,
      unit: "meter",
      quantity: 11.5,
      supplierPartyId: SUPPLIER.fabric,
      unitCost: { amount: 2450, currency: "EUR" },
      reason: { kind: "minimum" },
    },
    {
      stockItemId: ITEMS[1]!.id,
      name: ITEMS[1]!.name,
      sku: ITEMS[1]!.sku,
      unit: "square-meter",
      quantity: 5,
      supplierPartyId: SUPPLIER.foam,
      unitCost: { amount: 1890, currency: "EUR" },
      reason: { kind: "minimum" },
    },
    {
      stockItemId: ITEMS[2]!.id,
      name: ITEMS[2]!.name,
      sku: ITEMS[2]!.sku,
      unit: "piece",
      quantity: 22,
      supplierPartyId: null,
      unitCost: null,
      reason: { kind: "minimum" },
    },
  ]);
});

test("pieces are ordered whole, and amounts keep three decimals", () => {
  const [item] = ITEMS;
  const lines = toOrderLines([
    { ...item!, unit: "piece", minimum: 3, level: { ...item!.level, free: 0.5 } },
    { ...item!, minimum: 1, level: { ...item!.level, free: 0.1234 } },
  ]);
  expect(lines.map((line) => line.quantity)).toEqual([3, 0.877]);
});
