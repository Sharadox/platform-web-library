import { expect, test } from "@playwright/test";
import { findCutProblems } from "@sharadox/test-web-library/cut-check";
import { openScreen, type ScreenOpening } from "./look-check";

/** The screen widths nothing may be cut at: a desktop's, the narrowest phone's, and that phone's less its scrollbars. */
const WIDTHS = [1280, 320, 300] as const;

/**
 * Checks that nothing on a screen is cut off sideways: in both looks, at 1280, 320 and 300 px, no box (a card, a
 * button) holds more than its width (but one that ends its text with an ellipsis on purpose), and nothing is drawn
 * past the page's sides, so no button's words are ever clipped ("Elim…"). test-web-library's `findCutProblems`
 * leaves out what scrolls sideways on purpose (a phone's section menu, a row of tabs) and what no one sees yet (a
 * closed More Filters, inert or hidden content).
 *
 * @example
 * checkNothingCut("client-note-view", { path: "/pt/client/…" });
 */
export function checkNothingCut(screen: string, opening: Omit<ScreenOpening, "theme"> = {}) {
  for (const theme of ["plain", "decorated"] as const) {
    for (const width of WIDTHS) {
      test(`${screen}: nothing is cut at ${width} px (${theme})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await openScreen(page, screen, { ...opening, theme });
        const cut = await page.locator("body").evaluate(findCutProblems);
        expect(cut, `on the screen, ${cut.join("; ")}`).toEqual([]);
      });
    }
  }
}
