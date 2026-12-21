import { expect, test } from "vitest";
import {
  explainPlatformRefusal,
  isPlatformLocale,
  PLATFORM_WORDS,
  say,
} from "@sharadox/platform-web-library/platform-words";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";

test("a text is said in the locale", () => {
  expect(say(PLATFORM_WORDS.area.finance, "pt")).toBe("Finanças");
  expect(say(PLATFORM_WORDS.area.finance, "en")).toBe("Finance");
});

test("a refusal is explained by the platform first, then by the domain libraries, else generically", () => {
  expect(explainPlatformRefusal({ reason: "scope" }, "en")).toBe("This isn't yours to change.");
  expect(explainPlatformRefusal({ reason: "task-blocked" }, "pt")).toBe(WORK_WORDS.refusal["task-blocked"].pt);
  expect(explainPlatformRefusal({ reason: "nothing-like-it" }, "en")).toBe(PLATFORM_WORDS.common.failed.en);
  expect(explainPlatformRefusal({ reason: "toString" }, "en")).toBe(PLATFORM_WORDS.common.failed.en);
});

test("only English and Portuguese are the screens' languages", () => {
  expect(isPlatformLocale("pt")).toBe(true);
  expect(isPlatformLocale("en")).toBe(true);
  expect(isPlatformLocale("fr")).toBe(false);
});

test("every text is in both languages and nothing is empty", () => {
  for (const group of Object.values(PLATFORM_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
