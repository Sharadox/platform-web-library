import { expect, test } from "@playwright/test";
import { findCutProblems } from "@sharadox/test-web-library/cut-check";
import { openScreen, type ScreenOpening } from "./look-check";

/**
 * The screen widths every dialog must fit: a desktop's, the narrowest phone's, and that phone's less the 20 px a real
 * browser's scrollbars take there (the page's and the dialog's own; headless Chromium hides them, so a dialog that
 * fits here at 320 px could still be cut on a phone).
 */
const WIDTHS = [1280, 320, 300] as const;

/**
 * Checks that the dialogs a screen's buttons open fit them: in both looks, at 1280 px and at 320 px, each button (by
 * its name) is pressed, and the open dialog must not reach past its own width sideways (`scrollWidth` within
 * `clientWidth`), nor anything inside it: no box (a card) holds more than its width (but one that ends its text
 * with an ellipsis on purpose, as a select's chosen value does), and no
 * element drawn reaches past the dialog's sides, so no field or button is ever cut off at its side.
 *
 * @example
 * checkDialogsFit("client-list-page", ["Add Client", "Add Supplier"], { path: "/en/client" });
 */
export function checkDialogsFit(
  screen: string,
  buttons: readonly string[],
  opening: Omit<ScreenOpening, "theme"> = {},
) {
  for (const theme of ["plain", "decorated"] as const) {
    for (const width of WIDTHS) {
      for (const button of buttons) {
        test(`${screen}: the ${button} dialog fits ${width} px (${theme})`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await openScreen(page, screen, { ...opening, theme });
          await page.getByRole("button", { name: button, exact: true }).first().click();
          const dialog = page.locator("dialog[open]");
          await dialog.waitFor();
          // Its opening movement done (a scaled box measures smaller), and whatever it loads drawn.
          await page.waitForTimeout(400);
          const { scroll, client } = await dialog.evaluate((element) => ({
            scroll: element.scrollWidth,
            client: element.clientWidth,
          }));
          expect(scroll, `the ${button} dialog's content is ${scroll} px wide in ${client} px`).toBeLessThanOrEqual(
            client,
          );
          const cut = await dialog.evaluate(findCutProblems);
          expect(cut, `inside the ${button} dialog, ${cut.join("; ")}`).toEqual([]);
        });
      }
    }
  }
}
