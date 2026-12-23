// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { StockItemView } from "@sharadox/platform-web-library/stock-item-view";
import { ITEMS, LOCATIONS, SUPPLIER_NAMES, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

afterEach(() => {
  cleanup();
  navigation.refresh.mockClear();
});

const draw = (mayDelete: boolean) =>
  act(async () =>
    render(
      <StockItemView
        locale="en"
        words={WAREHOUSE_WORDS}
        items={Promise.resolve(ITEMS)}
        locations={Promise.resolve(LOCATIONS)}
        mayDelete={Promise.resolve(mayDelete)}
        perform={vi.fn()}
      />,
    ),
  );

test("the items with their stock, each place named by the configuration and linked to its location's page", async () => {
  await draw(true);
  expect(screen.getAllByText(ITEMS[0]!.name).length).toBeGreaterThan(0);
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links).toContain("/en/stock/location/9E5P3QXS");
  expect(document.body.textContent).toContain("Workshop");
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: /^More · / })[0]!));
  expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
});

test("an account that may not delete items gets no Delete", async () => {
  await draw(false);
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: /^More · / })[0]!));
  expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
});

test("an item added reads the page again (To Order follows its minimum at once); a refused one doesn't", async () => {
  const perform = vi.fn(async () => ({ result: null }) as never);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <StockItemView
          locale="en"
          words={WAREHOUSE_WORDS}
          items={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          mayDelete={Promise.resolve(false)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  const add = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add Item" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByRole("textbox", { name: "Name" }), { target: { value: "Velvet" } });
    fireEvent.change(dialog.getByRole("textbox", { name: "SKU" }), { target: { value: "VEL" } });
    await act(async () => fireEvent.submit(dialog.getByRole("textbox", { name: "Name" }).closest("form")!));
  };
  await add();
  expect(perform).toHaveBeenCalledWith("stock-item-create", expect.objectContaining({ sku: "VEL" }));
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
  perform.mockImplementation(async () => ({ reason: "sku-taken" }) as never);
  await add();
  expect(navigation.refresh).toHaveBeenCalledTimes(1);
});

test("Edit sets the item's supplier from the suppliers read (party-list), through stock-item-update", async () => {
  const perform = vi.fn(async () => ({ result: null }) as never);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <StockItemView
          locale="en"
          words={WAREHOUSE_WORDS}
          items={Promise.resolve(ITEMS)}
          locations={Promise.resolve(LOCATIONS)}
          suppliers={Promise.resolve(SUPPLIER_NAMES)}
          currency="EUR"
          mayDelete={Promise.resolve(false)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  await act(async () =>
    fireEvent.click(screen.getAllByRole("button", { name: "More · Brass Curtain Rail Brackets" })[0]!),
  );
  fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("combobox", { name: "Supplier" }));
  fireEvent.click(dialog.getByRole("option", { name: SUPPLIER_NAMES[1]!.name }));
  const cost = dialog.getByRole("spinbutton", { name: "Unit Cost" });
  fireEvent.change(cost, { target: { value: "4" } });
  fireEvent.blur(cost);
  await act(async () => fireEvent.submit(dialog.getByRole("textbox", { name: "Name" }).closest("form")!));
  expect(perform).toHaveBeenCalledWith(
    "stock-item-update",
    expect.objectContaining({
      suppliers: [{ supplierPartyId: SUPPLIER_NAMES[1]!.id, reference: "", unitCostAmount: 400 }],
    }),
  );
});
