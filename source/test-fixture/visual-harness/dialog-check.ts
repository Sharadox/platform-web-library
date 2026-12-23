import { expect, test } from "@playwright/test";
import { openScreen, type ScreenOpening } from "./look-check";

/**
 * The screen widths every dialog must fit: a desktop's, the narrowest phone's, and that phone's less the 20 px a real
 * browser's scrollbars take there (the page's and the dialog's own; headless Chromium hides them, so a dialog that
 * fits here at 320 px could still be cut on a phone).
 */
const WIDTHS = [1280, 320, 300] as const;

/**
 * What is cut off sideways inside a dialog (run in the page): each box (a card, a field) holding more than its own
 * width, whether it clips it or lets it spill, and each element drawn past the dialog's sides, described by its tag,
 * class and widths. Self-contained, as Playwright sends its source to the page.
 */
function findCutInside(dialog: Element): string[] {
  const name = (element: Element) =>
    `<${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? ` class="${element.className}"` : ""}>`;
  const box = dialog.getBoundingClientRect();
  const cut: string[] = [];
  for (const element of Array.from(dialog.querySelectorAll("*"))) {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const rect = element.getBoundingClientRect();
    // Hidden to the eye (a visually hidden label or input): nothing to cut.
    if (rect.width <= 1 || rect.height <= 1) continue;
    // A box (inline text measures no width of its own) holding more than its width: cut, or spilling out of it. One
    // that ends its text with an ellipsis (a select's chosen value) shortens it on purpose, and says so.
    const shortened = style.textOverflow === "ellipsis" && style.overflowX !== "visible";
    if (!style.display.startsWith("inline") && !shortened && element.scrollWidth > element.clientWidth + 1)
      cut.push(`${name(element)} holds ${element.scrollWidth} px in ${element.clientWidth} px`);
    else if (rect.left < box.left - 1 || rect.right > box.right + 1)
      cut.push(
        `${name(element)} reaches ${Math.round(rect.left - box.left)}–${Math.round(rect.right - box.left)} px of ${Math.round(box.width)} px`,
      );
  }
  return cut;
}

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
          const cut = await dialog.evaluate(findCutInside);
          expect(cut, `inside the ${button} dialog, ${cut.join("; ")}`).toEqual([]);
        });
      }
    }
  }
}
