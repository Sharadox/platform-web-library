import { expect, test, type Page } from "@playwright/test";
import { findButtonTextWraps } from "@sharadox/test-web-library/button-text-wrap-check";

/** How a screen's fixture opens: its look, and the address it pretends to be at (for the area menu). */
export interface ScreenOpening {
  theme?: "plain" | "decorated";
  path?: string;
  /** The address's `#…`: a tab a panel opens on (`money`, a job's Money tab). */
  hash?: string;
}

/** Opens a screen's fixture and waits until it is drawn, its data in. */
export async function openScreen(
  page: Page,
  screen: string,
  { theme = "plain", path = "/en", hash }: ScreenOpening = {},
) {
  await page.goto(`/?screen=${screen}&theme=${theme}&path=${encodeURIComponent(path)}${hash ? `#${hash}` : ""}`);
  await page.locator("body[data-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * How far the page reaches past the screen's width (0 or less: nothing sideways), measured against the screen's set
 * width: a phone's browser widens its layout to fit what overflows, so its own width would hide it.
 */
const overflowOf = async (page: Page) => {
  const width = page.viewportSize()!.width;
  return (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
};

/** The widths no button's words may wrap at: a desktop's, a common phone's and the narrowest phone's. */
const WRAP_WIDTHS = [1280, 390, 320] as const;

/**
 * The visual tests of a screen: its fixture in both looks, on the project's screen (a desktop or a phone) and at
 * 320 px, each failing when anything reaches past the screen's width sideways, and compared with its kept
 * screenshot; and (on the desktop project, setting each width itself) no button's words wrapping onto a second line
 * at 1280, 390 and 320 px (test-web-library's `findButtonTextWraps`).
 *
 * @example
 * checkScreenLook("platform-shell", { path: "/en/feed" });
 */
export function checkScreenLook(screen: string, opening: Omit<ScreenOpening, "theme"> = {}) {
  for (const theme of ["plain", "decorated"] as const) {
    test(`${screen} looks right (${theme})`, async ({ page }) => {
      await openScreen(page, screen, { ...opening, theme });
      expect(await overflowOf(page)).toBeLessThanOrEqual(0);
      await expect(page).toHaveScreenshot(`${theme}.png`, { fullPage: true });
    });
    test(`${screen} fits 320 px (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openScreen(page, screen, { ...opening, theme });
      expect(await overflowOf(page)).toBeLessThanOrEqual(0);
      await expect(page).toHaveScreenshot(`${theme}-320.png`, { fullPage: true });
    });
    test(`${screen}: no button's words wrap at 1280, 390 or 320 px (${theme})`, async ({ page }, information) => {
      test.skip(information.project.name !== "desktop", "the widths are set here");
      for (const width of WRAP_WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await openScreen(page, screen, { ...opening, theme });
        await expect
          .poll(() => page.locator("body").evaluate(findButtonTextWraps), { message: `at ${width} px` })
          .toEqual([]);
      }
    });
  }
}
