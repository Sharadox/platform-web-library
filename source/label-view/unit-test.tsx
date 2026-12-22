// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { LabelView } from "@sharadox/platform-web-library/label-view";
import { LABEL_RESULTS } from "../warehouse-label-page/test-fixture/results";
import { WAREHOUSE_WORDS } from "../test-fixture/stock-fixture";

afterEach(cleanup);

test("each shelf's label: its code big, the warehouse's name under it, the code to type", async () => {
  await act(async () =>
    render(
      <LabelView
        locale="pt"
        words={WAREHOUSE_WORDS}
        warehouse={Promise.resolve({ identifier: "workshop" })}
        labels={Promise.resolve(LABEL_RESULTS["warehouse-label-read"].items)}
      />,
    ),
  );
  expect(screen.getByText("Etiquetas · Workshop")).toBeTruthy();
  expect(screen.getAllByText("Workshop").length).toBe(3);
  expect(document.body.textContent).toContain("8D4N2PWR");
});
