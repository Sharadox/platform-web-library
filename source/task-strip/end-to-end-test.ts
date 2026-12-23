import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("task-strip", { path: "/en/feed" });

// On a desktop a strip longer than its card wraps onto more rows: nothing is cut off at the card's right edge, hidden
// behind a sideways scroll (on a phone it scrolls sideways, under the finger).
test("on a desktop, every task of a long strip shows, wrapped, none cut off at the right", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "a phone scrolls the strip sideways");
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
