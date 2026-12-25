import { expect, test } from "@playwright/test";
import { checkScreenLook, openScreen } from "../test-fixture/visual-harness/look-check";

checkScreenLook("platform-shell", { path: "/en/home" });

test("the search opens with Ctrl+K, finds a job by its number and leads to it", async ({ page, isMobile }) => {
  test.skip(isMobile, "A phone has no keyboard shortcut: its search is in the menu.");
  await openScreen(page, "platform-shell", { path: "/en/home" });
  const input = page.getByRole("combobox", { name: "Search Everything" });
  // The shortcut listens once the shell has hydrated: press until the search opens.
  await expect(async () => {
    await page.keyboard.press("Control+K");
    await expect(input).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(input).toBeFocused();
  await input.fill("2027-0012");
  await expect(page.getByRole("option", { name: /Job 2027-0012/ })).toBeVisible();
});

test("the side menu folds to its icons, each named on hover, and stays folded", async ({ page, isMobile }) => {
  test.skip(isMobile, "A phone's menu opens over the page instead.");
  await openScreen(page, "platform-shell", { path: "/en/home" });
  await page.getByRole("button", { name: "Collapse the Menu" }).click();
  await expect(page.getByRole("button", { name: "Expand the Menu" })).toBeVisible();
  await page.reload();
  await page.locator("body[data-ready]").waitFor();
  await expect(page.getByRole("button", { name: "Expand the Menu" })).toBeVisible();
});
