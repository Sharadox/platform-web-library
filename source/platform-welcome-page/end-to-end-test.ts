import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";
import { contrastOf } from "../test-fixture/visual-harness/contrast-check";
import { HARNESS_THEMES } from "../test-fixture/visual-harness/theme";

checkScreenLook("platform-welcome-page", { path: "/en" });

// Each point reads at WCAG AA (4.5:1) in every look, whatever text color the page around the platform sets: a site
// whose page is light and whose interface is dark (Luis Pires Decor's platform) inherited dark text on black cards.
for (const theme of ["plain", "decorated"] as const) {
  for (const [page, { page: around }] of Object.entries(HARNESS_THEMES)) {
    test(`platform-welcome-page points contrast (${theme}, on a ${page} page)`, async ({ page: browser }) => {
      await openScreen(browser, "platform-welcome-page", { theme, path: "/en" });
      await browser.evaluate((color) => (document.body.style.color = color), around.color);
      const points = browser.getByRole("listitem");
      await expect(points).toHaveCount(5);
      for (const point of await points.all()) {
        expect(await contrastOf(point), await point.innerText()).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
}

// Centered on every screen, also under a site's reset (`* { margin: 0 }`, unlayered), which outranks the screen's
// zero-weight defaults: the content sat in the left half of Luis Pires Decor's platform at 1440 px.
for (const width of [1440, 1280, 320]) {
  test(`platform-welcome-page is centered under a site's reset at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScreen(page, "platform-welcome-page", { path: "/en" });
    await page.addStyleTag({ content: "*, *::before, *::after { margin: 0 }" });
    const middle = await page.evaluate(() => document.querySelector("main")!.getBoundingClientRect());
    const center = middle.left + middle.width / 2;
    for (const part of [
      page.getByRole("heading", { level: 1 }),
      page.getByRole("list"),
      page.getByRole("link", { name: "Sign In" }),
    ]) {
      const box = (await part.boundingBox())!;
      expect(Math.abs(box.x + box.width / 2 - center), await part.innerText()).toBeLessThanOrEqual(1);
    }
    await expect(page).toHaveScreenshot(`centered-${width}.png`, { fullPage: true });
  });
}
