import { expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";

test("writes amounts, days and times in the language and the company's time zone", () => {
  const format = createEmailFormat("pt", "Europe/Lisbon");
  expect(format.money(createMoney(45_125, "EUR")).replace("\u00a0", " ")).toBe("451,25 €");
  expect(format.day("2027-01-10")).toBe("10/01/2027");
  expect(format.day(new Date("2027-07-10T23:30:00Z"))).toBe("11/07/2027");
  expect(format.time(new Date("2027-07-10T09:05:00Z"))).toBe("10:05");
  expect(createEmailFormat("en", "Europe/Lisbon").time(new Date("2027-01-10T15:00:00Z"))).toBe("15:00");
});
