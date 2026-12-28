// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { VehicleView } from "@sharadox/platform-web-library/vehicle-view";
import { VEHICLES } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

test("the company's vans with their plates, and Add Vehicle", async () => {
  await act(async () => render(<VehicleView locale="pt" vehicles={Promise.resolve(VEHICLES)} perform={vi.fn()} />));
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(document.body.textContent).toContain("02-TU-81");
  expect(document.body.textContent).toContain("Ford Ranger");
  expect(screen.getByRole("button", { name: "Adicionar Viatura" })).toBeTruthy();
});
