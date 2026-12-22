import { expect, test } from "vitest";
import { pickCompanyLocale } from "@sharadox/platform-web-library/company-locale-pick";

test("picks the company's language matching a chosen one, or its base, else the company's first", () => {
  expect(pickCompanyLocale(["pt", "en"], "EN")).toBe("en");
  expect(pickCompanyLocale(["pt", "en"], "en-GB")).toBe("en");
  expect(pickCompanyLocale(["pt", "en"], "de")).toBe("pt");
  expect(pickCompanyLocale(["pt", "en"], null)).toBe("pt");
  expect(pickCompanyLocale(["pt", "en"])).toBe("pt");
});
