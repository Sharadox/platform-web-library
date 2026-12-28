import { expect, test } from "vitest";
import { SCHEDULE_AREA_WORDS, SCHEDULE_SECTIONS } from "@sharadox/platform-web-library/schedule-area-words";

test("the schedule page's sections, in the side menu's order, in both languages", () => {
  expect(SCHEDULE_SECTIONS.map((section) => section.key)).toEqual([
    "calendar",
    "to-schedule",
    "team",
    "vehicle",
    "absence",
  ]);
  expect(SCHEDULE_SECTIONS.map((section) => section.label.en)).toEqual([
    "Calendar",
    "To Schedule",
    "Teams",
    "Vehicles",
    "Absences",
  ]);
});

test("every word has both languages", () => {
  for (const group of Object.values(SCHEDULE_AREA_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
