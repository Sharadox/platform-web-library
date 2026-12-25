import { expect, test } from "@playwright/test";
import { checkNothingCut } from "../test-fixture/visual-harness/cut-check";
import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("stock-page", { path: "/en/stock" });
checkDialogsFit("stock-page", ["Add Item", "Record Arrival", "Cancel Order", "New Supplier Order"], {
  path: "/en/stock",
});
checkNothingCut("stock-page", { path: "/en/stock" });

for (const width of [390, 320])
  for (const theme of ["plain", "decorated"] as const)
    test(`stock-page: an opened warehouse keeps Hide Locations, Print Labels and More on one row at ${width} px (${theme})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openScreen(page, "stock-page", { path: "/en/stock", theme });
      await page.getByRole("button", { name: "Show Locations" }).first().click();
      const tops = await Promise.all(
        [
          page.getByRole("button", { name: "Hide Locations" }).first(),
          page.getByRole("link", { name: "Print Labels" }).first(),
          page.getByRole("button", { name: /^More for/ }).first(),
        ].map(async (button) => {
          const box = (await button.boundingBox())!;
          return Math.round(box.y + box.height / 2);
        }),
      );
      expect(Math.max(...tops) - Math.min(...tops), `centers ${tops.join(", ")}`).toBeLessThanOrEqual(2);
    });
