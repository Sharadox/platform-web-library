// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ReportProfitTable } from "@sharadox/platform-web-library/report-profit-table";
import { redactPrices } from "@sharadox/platform-web-library/price-redact";
import { PROFITS } from "@sharadox/platform-web-library/test-fixture/report-data";
import type { ReportProfit } from "@sharadox/platform-web-library/report-profit-table/type";

afterEach(cleanup);

const draw = (profits: ReportProfit[], locale: "en" | "pt" = "en") =>
  act(async () => render(<ReportProfitTable locale={locale} currency="EUR" profits={Promise.resolve(profits)} />));

test("each job's price, materials, labor, profit and margin, leading to the job, and the total profit", async () => {
  await draw(PROFITS);
  const table = screen.getByRole("table", { name: "Profit per Job" });
  const sofa = within(table).getByRole("row", { name: /Sofa/ });
  expect(within(sofa).getByRole("link", { name: "2026-0012 · Sofa" }).getAttribute("href")).toBe(
    "/en/job/0195f2a4-0000-7000-8000-00000000a001",
  );
  for (const shown of ["€1,000.00", "€300.00", "€100.00", "€600.00", "60%", "4h"])
    expect(within(sofa).getByText(new RegExp(shown.replace(/[.$]/g, "\\$&")))).toBeTruthy();
  const chairs = within(table).getByRole("row", { name: /Chairs/ });
  expect(within(chairs).getByText("Missing Costs")).toBeTruthy();
  expect(within(sofa).queryByText("Missing Costs")).toBeNull();
  expect(screen.getByText("Total Profit").parentElement!.textContent).toContain("€550.00");
});

test("in Portuguese, the locale's numbers", async () => {
  await draw(PROFITS, "pt");
  expect(screen.getByRole("table", { name: "Lucro por Trabalho" })).toBeTruthy();
  expect(screen.getByText("Lucro Total").parentElement!.textContent).toMatch(/550,00\s€/);
});

test("prices hidden (an account without price:read): no amount, no margin, no total, and why", async () => {
  await draw(redactPrices(PROFITS));
  const sofa = screen.getByRole("row", { name: /Sofa/ });
  expect(sofa.textContent).not.toMatch(/€|%/);
  expect(within(sofa).getByText("4h")).toBeTruthy();
  expect(screen.queryByText("Total Profit")).toBeNull();
  expect(screen.getByText("Prices aren't shown to your account.")).toBeTruthy();
});

test("no jobs yet: says so", async () => {
  await draw([]);
  expect(screen.getByText("No Jobs Yet")).toBeTruthy();
  expect(screen.queryByText("Total Profit")).toBeNull();
});

test("while the profits are on their way: the table with skeleton rows", async () => {
  await act(async () => render(<ReportProfitTable locale="en" currency="EUR" />));
  expect(screen.getByRole("table", { name: "Profit per Job" })).toBeTruthy();
  expect(screen.queryByText("No Jobs Yet")).toBeNull();
});

test("sorted by any amount or the margin, a missing one counted as nothing", async () => {
  await draw(PROFITS);
  const titles = () =>
    within(screen.getByRole("table"))
      .getAllByRole("link")
      .map((link) => link.textContent!.slice(0, 9));
  for (const column of ["Price", "Materials", "Labor", "Profit", "Margin"]) {
    await act(async () => fireEvent.click(screen.getByRole("button", { name: column })));
    expect(titles()).toEqual(["2026-0013", "2026-0012"]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: column })));
    expect(titles()).toEqual(["2026-0012", "2026-0013"]);
  }
  cleanup();
  await draw(redactPrices(PROFITS));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Profit" })));
  expect(titles()).toHaveLength(2);
});

// The sort select's value is the order the jobs are in, never its own label again ("Sort By" as label and value).
test("the sort select shows the order the jobs are in: the most profit first", async () => {
  await draw(PROFITS);
  expect(screen.getByRole("combobox", { name: "Sort By" }).textContent).toBe("Profit, Descending");
  const rows = within(screen.getByRole("table", { name: "Profit per Job" }))
    .getAllByRole("row")
    .slice(1);
  const profits = PROFITS.map((row) => row.profit!.amount).toSorted((one, other) => other - one);
  expect(rows[0]!.textContent).toContain(PROFITS.find((row) => row.profit!.amount === profits[0])!.title);
});
