import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("label-sheet", { path: "/en/job" });

test("on a phone the sheet scrolls from its first label, never hiding its start", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openScreen(page, "label-sheet", { path: "/en/job" });
  const first = (await page.locator("[class*=_sheet_]").first().boundingBox())!;
  expect(first.x).toBeGreaterThanOrEqual(0);
});
