import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("work-file-section", { path: "/en/work" });

// The form opens only from Add Files, and fits a 320 px phone: what the files are for, the drop zone, Close.
for (const width of [1440, 320]) {
  test(`work-file-section's form at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScreen(page, "work-file-section", { path: "/en/work" });
    await expect(page.getByRole("group", { name: "Add Files" })).toHaveCount(0);
    await page.getByRole("button", { name: "Add Files" }).click();
    await expect(page.getByRole("group", { name: "Add Files" })).toBeVisible();
    await page.getByRole("combobox", { name: "For" }).click();
    await page.getByRole("option", { name: "Linen Curtains, Pinch Pleat" }).click();
    await expect(page.getByText("Drop photos here, or choose them. Up to 25 MB each.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page).toHaveScreenshot(`form-${width}.png`, { fullPage: true });
  });
}
checkDialogsFit("work-file-section", ["View Sofa today.heic"], { path: "/en/work" });
