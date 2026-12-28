// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { afterEach, expect, test, vi } from "vitest";
import { WarehouseView } from "@sharadox/platform-web-library/warehouse-view";
import { WAREHOUSE_WORDS, WAREHOUSES } from "../test-fixture/stock-fixture";

const navigation = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => navigation,
}));

afterEach(cleanup);

const draw = (mayDelete: boolean) =>
  act(async () =>
    render(
      <WarehouseView
        locale="pt"
        words={WAREHOUSE_WORDS}
        warehouses={Promise.resolve(WAREHOUSES)}
        mayDelete={Promise.resolve(mayDelete)}
        perform={vi.fn()}
      />,
    ),
  );

/** Opens every warehouse's locations (each warehouse starts closed). */
const openAll = () =>
  act(async () => {
    for (const button of screen.getAllByRole("button", { name: /Mostrar Localizações/ })) fireEvent.click(button);
  });

test("both warehouses, closed at first, then their shelves, each linked to its page, and their label sheets", async () => {
  await draw(true);
  expect(screen.getByText("Showroom and Office")).toBeTruthy();
  expect(screen.queryByRole("table")).toBeNull();
  await openAll();
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links).toContain("/pt/stock/location/7K3M9QXZ");
  expect(links).toContain(`/pt/stock/label/${WAREHOUSES[1]!.id}`);
  expect(screen.getAllByRole("button", { name: /^Mais para/ }).length).toBeGreaterThan(0);
});

test("an account that may not delete gets no Delete", async () => {
  await draw(false);
  await openAll();
  expect(screen.queryAllByRole("button", { name: /^Mais para/ })).toHaveLength(0);
});

test("a change done reads the page again", async () => {
  const perform = vi.fn(async () => ({ result: null }) as never);
  await act(async () =>
    render(
      <ToastProvider label="Notificações" dismissLabel="Fechar">
        <WarehouseView
          locale="pt"
          words={WAREHOUSE_WORDS}
          warehouses={Promise.resolve(WAREHOUSES)}
          mayDelete={Promise.resolve(true)}
          perform={perform}
        />
      </ToastProvider>,
    ),
  );
  await openAll();
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: /^Mais para/ })[0]!));
  await act(async () => fireEvent.click(screen.getByRole("menuitem", { name: /Eliminar/ })));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(perform).toHaveBeenCalled();
  expect(navigation.refresh).toHaveBeenCalled();
});
