import { expect, test } from "vitest";
import { writeDateTexts } from "@sharadox/platform-web-library/date-text-write";

test("every Date, however deep, becomes its ISO text; everything else stays", () => {
  const startsAt = new Date("2027-03-01T09:00:00Z");
  expect(
    writeDateTexts({ taskId: "a", count: 2, none: null, slots: [{ startsAt, chosen: true }], when: startsAt }),
  ).toEqual({
    taskId: "a",
    count: 2,
    none: null,
    slots: [{ startsAt: "2027-03-01T09:00:00.000Z", chosen: true }],
    when: "2027-03-01T09:00:00.000Z",
  });
  expect(writeDateTexts(undefined)).toBeUndefined();
  expect(writeDateTexts("text")).toBe("text");
});
