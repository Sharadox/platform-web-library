import { expect, test } from "vitest";
import { calendarWindow } from "@sharadox/platform-web-library/calendar-window";

test("the days a month's calendar shows, a week either side of the month, within the 62 days a list reads", () => {
  // ISO text, as `appointment-list` takes it (a `Date` is refused as input).
  expect(calendarWindow("2027-01-12")).toEqual({
    month: "2027-01",
    from: "2026-12-25T00:00:00.000Z",
    to: "2027-02-12T00:00:00.000Z",
  });
  const { from, to } = calendarWindow("2027-03-31");
  expect((Date.parse(to) - Date.parse(from)) / 86_400_000).toBe(49);
});
