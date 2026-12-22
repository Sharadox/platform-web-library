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
