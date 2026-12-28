import { expect, test } from "vitest";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";

test("makes every amount null and empties every discount list, wherever they are", () => {
  const output = {
    id: "item",
    quantity: 2,
    unitPrice: { amount: 5000, currency: "EUR" },
    taxRate: { identifier: "standard-23", basisPoints: 2300 },
    discounts: [{ id: "discount", basisPoints: 500, amount: null }],
    lines: [{ amount: { amount: 100, currency: "EUR" }, at: new Date("2027-01-04T10:00:00Z") }],
    note: null,
  };
  expect(redactPrices(output)).toEqual({
    id: "item",
    quantity: 2,
    unitPrice: null,
    taxRate: { identifier: "standard-23", basisPoints: 2300 },
    discounts: [],
    lines: [{ amount: null, at: new Date("2027-01-04T10:00:00Z") }],
    note: null,
  });
  expect(redactPrices([{ amount: 1, currency: "EUR" }])).toEqual([null]);
  expect(redactPrices("text")).toBe("text");
});

test("makes every margin null too: a ratio of prices tells them", () => {
  expect(
    redactPrices({
      jobId: "job",
      profit: { amount: 4000, currency: "EUR" },
      marginBasisPoints: 3_650,
      jobs: [{ marginBasisPoints: 1_200, hours: 3 }],
    }),
  ).toEqual({ jobId: "job", profit: null, marginBasisPoints: null, jobs: [{ marginBasisPoints: null, hours: 3 }] });
});
