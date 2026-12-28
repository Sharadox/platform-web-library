import { expect, test } from "vitest";
import { CONFIGURATION_SECTIONS, CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";

test("the Configuration area's sections, in the plan's order", () => {
  expect(CONFIGURATION_SECTIONS.map((section) => section.key)).toEqual([
    "item-types",
    "task-types",
    "task-templates",
    "payment-schedule",
    "warehouses",
    "tax-rates",
    "terms-versions",
    "staff",
  ]);
  expect(CONFIGURATION_SECTIONS[0]!.label.en).toBe("Item Types and Base Prices");
});

test("every text is in both languages and nothing is empty", () => {
  for (const group of Object.values(CONFIGURATION_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
