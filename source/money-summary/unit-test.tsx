// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MoneySummary } from "@sharadox/platform-web-library/money-summary";

afterEach(cleanup);
const euro = (amount: number) => ({ amount, currency: "EUR" });

test("shows each line with its discounts, the job's discounts, the taxes and the totals, the locale's way", () => {
  render(
    <MoneySummary
      locale="en"
      caption="Quotation Totals"
      lines={[
        {
          key: "sofa",
          label: "Three-seat sofa",
          detail: "2 pcs × €450.00",
          amount: euro(90_000),
          discounts: [{ key: "loyal", label: "Loyal client", amount: euro(5_000) }],
        },
        { key: "cushion", label: "Cushions", amount: euro(6_000) },
      ]}
      discounts={[{ key: "spring", label: "Spring", amount: euro(1_000) }]}
      taxes={[{ key: "23", label: "VAT 23%", amount: euro(16_822) }]}
      totals={[
        { key: "net", label: "Net", amount: euro(73_178) },
        { key: "total", label: "Total", amount: euro(90_000), strong: true },
      ]}
    />,
  );
  const list = screen.getByRole("list", { name: "Quotation Totals" });
  const rows = within(list).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "Three-seat sofa2 pcs × €450.00€900.00",
    "Loyal client−€50.00",
    "Cushions€60.00",
    "Spring−€10.00",
    "VAT 23%€168.22",
    "Net€731.78",
    "Total€900.00",
  ]);
  expect(rows.at(-1)!.dataset.strong).toBe("");
});

test("a hidden amount (null) is drawn as nothing, never as zero, and the Portuguese way writes euros after", () => {
  render(
    <MoneySummary
      locale="pt"
      caption="Totais"
      lines={[{ key: "sofa", label: "Sofá", amount: null, discounts: [{ key: "d", label: "Desconto", amount: null }] }]}
      totals={[
        { key: "total", label: "Total", amount: null },
        { key: "paid", label: "Pago", amount: euro(123_456) },
      ]}
    />,
  );
  const rows = screen.getAllByRole("listitem");
  expect(rows.map((row) => row.textContent!.replaceAll("\u00a0", " "))).toEqual([
    "Sofá",
    "Desconto",
    "Total",
    "Pago1234,56 €",
  ]);
  expect(screen.queryByText(/0,00/)).toBeNull();
});

test("with no lines it says what is empty, when told", () => {
  render(<MoneySummary locale="en" caption="Totals" totals={[]} empty="No lines yet." />);
  expect(screen.getByText("No lines yet.")).toBeTruthy();
  cleanup();
  render(<MoneySummary locale="en" caption="Totals" totals={[]} />);
  expect(screen.getByRole("list", { name: "Totals" }).children).toHaveLength(0);
});
