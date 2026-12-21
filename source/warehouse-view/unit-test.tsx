// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { WarehouseView } from "@sharadox/platform-web-library/warehouse-view";
import { WAREHOUSE_WORDS, WAREHOUSES } from "../test-fixture/stock-fixture";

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

test("both warehouses with their shelves, each linked to its page, and their label sheets", async () => {
  await draw(true);
  expect(screen.getByText("Showroom and Office")).toBeTruthy();
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links).toContain("/pt/stock/location/7K3M9QXZ");
  expect(links).toContain(`/pt/stock/label/${WAREHOUSES[1]!.id}`);
  expect(screen.getAllByRole("button", { name: /Eliminar/ }).length).toBeGreaterThan(0);
});

test("an account that may not delete gets no Delete", async () => {
  await draw(false);
  expect(screen.queryAllByRole("button", { name: /Eliminar/ })).toHaveLength(0);
});
