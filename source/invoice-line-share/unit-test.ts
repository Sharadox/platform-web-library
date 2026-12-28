import { expect, test } from "vitest";
import { shareInvoiceLines } from "@sharadox/platform-web-library/invoice-line-share";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";

const euro = (amount: number) => ({ amount, currency: "EUR" });
const line = (description: string, total: number, taxBasisPoints = 2300) => ({
  itemId: description,
  position: 0,
  description,
  quantity: "1",
  taxBasisPoints,
  unitAmount: euro(total),
  amount: euro(total),
  discounts: [],
  discount: euro(0),
  jobDiscount: euro(0),
  net: euro(0),
  tax: euro(0),
  total: euro(total),
});
const totals = (pricesIncludeTax: boolean, lines: ReturnType<typeof line>[]) =>
  ({ jobId: "job", currency: "EUR", pricesIncludeTax, lines }) as unknown as JobTotals;

test("shares an amount over the lines in proportion, adding up to it", () => {
  const lines = shareInvoiceLines(totals(true, [line("Cortina", 30_000), line("Almofada", 10_000, 600)]), euro(20_001));
  expect(lines).toEqual([
    { description: "Cortina", quantity: 1, unitAmount: euro(15_001), taxRateBasisPoints: 2300 },
    { description: "Almofada", quantity: 1, unitAmount: euro(5000), taxRateBasisPoints: 600 },
  ]);
});

test("gives nets without tax, cuts long descriptions and leaves out lines without a share", () => {
  const long = "x".repeat(250);
  expect(shareInvoiceLines(totals(false, [line(long, 12_300), line("Nada", 0)]), euro(12_300))).toEqual([
    { description: "x".repeat(200), quantity: 1, unitAmount: euro(10_000), taxRateBasisPoints: 2300 },
  ]);
  expect(shareInvoiceLines(totals(true, [line("Cortina", 30_000), line("Fita", 1)]), euro(1))).toEqual([
    { description: "Cortina", quantity: 1, unitAmount: euro(1), taxRateBasisPoints: 2300 },
  ]);
  expect(shareInvoiceLines(totals(true, []), euro(100))).toEqual([]);
});
