import { expect, test } from "vitest";
import { monthBefore, monthOptions, monthSpan, monthWords } from "@sharadox/platform-web-library/month-option";

test("a month some months before today's, across years", () => {
  expect(monthBefore("2027-01-04", 0)).toBe("2027-01");
  expect(monthBefore("2027-01-04", 1)).toBe("2026-12");
  expect(monthBefore("2027-01-04", 13)).toBe("2025-12");
});

test("a month's first and last days, February of a leap year too", () => {
  expect(monthSpan("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  expect(monthSpan("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
});

test("a month's name in Title Case, in both languages", () => {
  expect(monthWords("2026-12", "en")).toBe("December 2026");
  expect(monthWords("2026-12", "pt")).toBe("Dezembro de 2026");
});

test("the options of a month select: the latest first, as many as asked", () => {
  expect(monthOptions("2027-01-04", 3, "en")).toEqual([
    { value: "2027-01", label: "January 2027" },
    { value: "2026-12", label: "December 2026" },
    { value: "2026-11", label: "November 2026" },
  ]);
});
