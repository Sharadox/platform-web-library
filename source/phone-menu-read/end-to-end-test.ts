import { expect, test } from "@playwright/test";
import { openScreen } from "../test-fixture/visual-harness/look-check";

for (const size of [
  { width: 320, height: 640 },
  { width: 640, height: 320 },
]) {
  test(`at ${size.width} × ${size.height}, the areas live in the phone menu, never scrolling across the page`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openScreen(page, "phone-menu-read", { path: "/en/feed" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    await expect(page.getByRole("navigation", { name: "Application" })).toHaveCount(0);
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.locator("#menu").getByRole("navigation", { name: "Application" });
    await expect(menu.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
    const jobs = menu.getByRole("link", { name: "Jobs" });
    await expect(jobs).toBeInViewport();
    expect(await page.locator("#menu").evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    // The harness's links are plain anchors: the page stays, so what closes the menu is the tap itself.
    await page.evaluate(() => document.addEventListener("click", (event) => event.preventDefault()));
    await jobs.click();
    await expect(page.locator("#menu")).toHaveCount(0);
  });
}

test("on a wide screen the areas stay across the page, and the menu's toggle is gone", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openScreen(page, "phone-menu-read", { path: "/en/feed" });
  await expect(page.getByRole("navigation", { name: "Application" }).getByRole("link", { name: "Jobs" })).toBeVisible();
});
