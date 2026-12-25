import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("task-strip", { path: "/en/feed" });

// A strip longer than its card wraps onto more rows on a desktop and goes one task under another on a phone: nothing
// is ever cut off at the card's right edge, hidden behind a sideways scroll.
test("every task of a long strip shows, none cut off at the right, on a desktop and on a phone", async ({ page }) => {
  await openScreen(page, "task-strip", { path: "/en/feed" });
  const strips = page.locator("ol[aria-label]");
  expect(await strips.count()).toBe(2);
  for (const strip of await strips.all()) {
    const box = strip.locator("xpath=..");
    const { scroll, client } = await box.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client + 1);
  }
});
