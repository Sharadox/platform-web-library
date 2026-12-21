import { expect, test } from "vitest";
import { calendarWindow } from "@sharadox/platform-web-library/calendar-window";

test("the days a month's calendar shows, a week either side of the month, within the 62 days a list reads", () => {
  expect(calendarWindow("2027-01-12")).toEqual({
    month: "2027-01",
    from: new Date("2026-12-25T00:00:00.000Z"),
    to: new Date("2027-02-12T00:00:00.000Z"),
  });
  const { from, to } = calendarWindow("2027-03-31");
  expect((to.getTime() - from.getTime()) / 86_400_000).toBe(49);
});
