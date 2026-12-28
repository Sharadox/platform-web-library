// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { afterEach, expect, test, vi } from "vitest";
import type { StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import { LocationView } from "@sharadox/platform-web-library/location-view";
import { ITEMS, LOCATION_STOCK, WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => navigation,
}));

afterEach(cleanup);

const draw = async (location: StorageLocationStock | null, mayMove: boolean) => {
  await act(async () =>
    render(
      <LocationView
        locale="en"
        words={WAREHOUSE_WORDS}
        location={Promise.resolve(location)}
        stockItems={Promise.resolve(ITEMS)}
        mayMove={Promise.resolve(mayMove)}
        perform={vi.fn()}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
};

test("a shelf's page: its warehouse and code, what is there, and Move Here for an account that may", async () => {
  await draw(LOCATION_STOCK, true);
  expect(document.body.textContent).toContain("Workshop");
  expect(document.body.textContent).toContain("F-03");
  expect(screen.getAllByText(ITEMS[0]!.name).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Move Here" })).toBeTruthy();
});

test("an account that may not move stock sees what is there without Move Here", async () => {
  await draw(LOCATION_STOCK, false);
  expect(screen.queryByRole("button", { name: "Move Here" })).toBeNull();
});

test("a label no shelf has says so", async () => {
  await draw(null, true);
  expect(screen.getByText("No Such Location")).toBeTruthy();
});

test("a move done reads the page again", async () => {
  const perform = vi.fn(async () => ({ result: null }) as never);
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <LocationView
          locale="en"
          words={WAREHOUSE_WORDS}
          location={Promise.resolve(LOCATION_STOCK)}
          stockItems={Promise.resolve(ITEMS)}
          mayMove={Promise.resolve(true)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Move Here" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("combobox", { name: "Item" }));
  fireEvent.click(dialog.getAllByRole("option")[0]!);
  fireEvent.click(dialog.getByRole("combobox", { name: "From" }));
  fireEvent.click(dialog.getAllByRole("option")[0]!);
  await act(async () => fireEvent.submit(dialog.getByRole("combobox", { name: "Item" }).closest("form")!));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(perform).toHaveBeenCalledWith("stock-movement-create", expect.objectContaining({ kind: "transfer" }));
  expect(navigation.refresh).toHaveBeenCalled();
});
