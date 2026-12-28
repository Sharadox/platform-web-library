// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MaterialLocation } from "@sharadox/platform-web-library/material-location";

afterEach(cleanup);

test("an arrived material: where it is, with the way to the map of shelves", () => {
  render(
    <MaterialLocation
      locale="en"
      name="Linen Fabric, Natural"
      quantity="6 m"
      state="arrived"
      warehouse="Workshop"
      code="F-03"
      href="/en/stock/location/7K3MQXZ9"
    />,
  );
  const group = screen.getByRole("group", { name: "Linen Fabric, Natural" });
  expect(group.textContent).toContain("6 m");
  expect(group.textContent).toContain("Arrived");
  expect(group.textContent).toContain("Workshop · F-03");
  expect(screen.getByRole("link", { name: /Show on Map of Shelves/ }).getAttribute("href")).toBe(
    "/en/stock/location/7K3MQXZ9",
  );
});

test("a material on its way: when it is expected, no place and no map yet", () => {
  render(<MaterialLocation locale="pt" name="Espuma" state="pending" expectedOn="2027-01-04" />);
  const group = screen.getByRole("group", { name: "Espuma" });
  expect(group.textContent).toContain("Ainda Não Chegou");
  expect(group.textContent).toContain("Previsto para 4 de janeiro de 2027");
  expect(group.textContent).toContain("Ainda sem Local");
  expect(screen.queryByRole("link")).toBeNull();
});

test("every state has its words; a place without a warehouse shows its code alone", () => {
  for (const [state, words] of [
    ["partly-arrived", "Partly Arrived"],
    ["in-stock", "In Stock"],
    ["short", "Not Enough in Stock"],
  ] as const) {
    render(<MaterialLocation locale="en" name={state} state={state} code="A-01" />);
    const group = screen.getByRole("group", { name: state });
    expect(group.textContent).toContain(words);
    expect(group.textContent).toContain("A-01");
    expect(group.textContent).not.toContain("·");
    cleanup();
  }
});
