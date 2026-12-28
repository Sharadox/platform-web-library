import { expect, test } from "vitest";
import { writeDocumentDate } from "@sharadox/platform-web-library/document-date-write";

test("writes a day as documents write it in each language", () => {
  expect(writeDocumentDate("2027-01-20", "pt-PT")).toBe("20/01/2027");
  expect(writeDocumentDate("2027-01-20", "en-GB")).toBe("20/01/2027");
});

test("writes an instant as the day it is in the company's time zone", () => {
  expect(writeDocumentDate(new Date("2026-12-31T23:30:00Z"), "pt-PT", "Europe/Lisbon")).toBe("31/12/2026");
  expect(writeDocumentDate(new Date("2026-12-31T23:30:00Z"), "pt-PT", "Europe/Madrid")).toBe("01/01/2027");
});
