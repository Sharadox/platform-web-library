// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ItemPrice } from "@sharadox/platform-web-library/item-price";
import { renderJob } from "../test-fixture/job-render";
import { ARMCHAIR, ITEMS, SOFA, TOTALS } from "../test-fixture/job-fixture";
import type { Item } from "@sharadox/work-web-library/item-select/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});
type Answer = { result: unknown } | { reason: string };

const open = async ({
  item = ITEMS[0] as unknown as Item,
  write = true,
  totals = TOTALS as never,
  answer = { result: null } as Answer,
} = {}) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<Answer>>(async () => answer);
  await renderJob(
    <ItemPrice
      locale="en"
      perform={perform}
      currency="EUR"
      item={Promise.resolve(item)}
      totals={Promise.resolve(totals)}
      mayWrite={Promise.resolve(write)}
    />,
  );
  return perform;
};

test("the item's line as the client pays it, its unit price typed by staff, and its discounts", async () => {
  await open();
  const line = screen.getByRole("list", { name: "This Item" });
  expect(
    within(line)
      .getAllByRole("listitem")
      .map((row) => row.textContent),
  ).toEqual([
    "This Item1 pcs × €1,450.00€1,450.00",
    "Loyal client−€72.50",
    "Job Discount−€68.88",
    "VAT 23%€244.70",
    "Total€1,308.62",
  ]);
  expect(screen.getByText("Price Typed by Staff")).toBeTruthy();
  const list = screen.getByRole("list", { name: "Discounts" });
  expect(within(list).getByText("Loyal client")).toBeTruthy();
  expect(within(list).getByText("5%")).toBeTruthy();
});

test("Edit sets the unit price; Reset to Base Price; Remove goes at once and comes back when refused", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const field = document.querySelector('input[name="unitAmount"]') as HTMLInputElement;
  fireEvent.change(screen.getByRole("textbox", { name: "Unit Price" }), { target: { value: "1500" } });
  void field;
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(perform).toHaveBeenCalledWith("item-price-set", { itemId: SOFA, unitAmount: 150_000 }));
  fireEvent.click(await screen.findByRole("button", { name: "Reset to Base Price" }));
  expect(await screen.findByText("Base price restored.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("item-price-reset", { itemId: SOFA });
  fireEvent.click(screen.getByRole("button", { name: "Remove Loyal client" }));
  expect(screen.queryByRole("list", { name: "Discounts" })).toBeNull();
  expect(await screen.findByText("Discount removed.")).toBeTruthy();
  cleanup();
  await open({ answer: { reason: "scope" } });
  fireEvent.click(screen.getByRole("button", { name: "Remove Loyal client" }));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  await waitFor(() =>
    expect(within(screen.getByRole("list", { name: "Discounts" })).getByText("Loyal client")).toBeTruthy(),
  );
});

test("Add Discount: a percentage or a fixed amount, then discount-create", async () => {
  const perform = await open();
  fireEvent.click(screen.getByRole("button", { name: "Add Discount" }));
  const add = screen.getByRole("button", { name: "Add" });
  expect((add as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByRole("textbox", { name: "Description" }), { target: { value: " Spring " } });
  const value = screen.getByRole("spinbutton", { name: "Value" });
  fireEvent.change(value, { target: { value: "10" } });
  fireEvent.blur(value);
  fireEvent.click(add);
  expect(await screen.findByText("Discount added.")).toBeTruthy();
  expect(perform).toHaveBeenCalledWith("discount-create", { itemId: SOFA, description: "Spring", basisPoints: 1000 });
  fireEvent.click(screen.getByRole("button", { name: "Add Discount" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Description" }), { target: { value: "Fabric left over" } });
  fireEvent.click(screen.getByRole("combobox", { name: "Kind" }));
  fireEvent.click(screen.getByRole("option", { name: "Fixed Amount" }));
  const amount = screen.getByRole("spinbutton", { name: "Value" });
  fireEvent.change(amount, { target: { value: "25.5" } });
  fireEvent.blur(amount);
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  await waitFor(() =>
    expect(perform).toHaveBeenLastCalledWith("discount-create", {
      itemId: SOFA,
      description: "Fabric left over",
      amount: 2550,
    }),
  );
  cleanup();
  await open({ answer: { reason: "scope" } });
  fireEvent.click(screen.getByRole("button", { name: "Add Discount" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Description" }), { target: { value: "Spring" } });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Value" }), { target: { value: "5" } });
  fireEvent.blur(screen.getByRole("spinbutton", { name: "Value" }));
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("This isn't yours to change.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByRole("button", { name: "Add Discount" })).toBeTruthy();
});

test("no price yet, a base price, a fixed discount, and no buttons without price:write", async () => {
  await open({
    item: {
      ...ITEMS[1],
      unitPrice: null,
      discounts: [{ id: "d9", description: "Old stock", basisPoints: null, amount: { amount: 1000, currency: "EUR" } }],
    } as unknown as Item,
    totals: null as never,
    write: false,
  });
  expect(screen.getAllByText("No price yet.").length).toBeGreaterThan(0);
  expect(screen.getByText("Base Price")).toBeTruthy();
  expect(screen.getByText("€10.00")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Edit" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
  cleanup();
  await open({
    item: { ...ITEMS[1], discounts: [] } as unknown as Item,
    totals: { ...TOTALS, lines: [{ ...TOTALS.lines[1]!, unitAmount: null }] } as never,
  });
  expect(screen.getByText("No discounts.")).toBeTruthy();
  expect(screen.getByText("2 pcs")).toBeTruthy();
  void ARMCHAIR;
});
