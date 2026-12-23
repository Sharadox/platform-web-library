import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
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

/** Every refusal code thrown as `new <Something>Refusal("<code>"…)` in these files' text. */
function thrownCodes(folder: string, extension: string): string[] {
  const codes = new Set<string>();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(extension) || entry.name.includes("test")) continue;
    const text = readFileSync(join(entry.parentPath, entry.name), "utf8");
    for (const [, code] of text.matchAll(/Refusal\(\s*"([a-z0-9-]+)"/g)) codes.add(code!);
  }
  return [...codes].sort();
}

test("every refusal the work and its operations can give has words in English and Portuguese", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const libraries = ["work", "stock", "payment", "invoice", "referral", "schedule", "party", "lead", "reminder"];
  const codes = new Set([
    ...libraries.flatMap((library) =>
      thrownCodes(join(root, "node_modules", "@sharadox", `${library}-web-library`, "distribution"), ".js"),
    ),
    ...thrownCodes(join(root, "source"), ".ts"),
  ]);
  expect(codes.size).toBeGreaterThan(100);
  const unsaid = [...codes].filter((reason) =>
    (["en", "pt"] as const).some(
      (locale) => explainPlatformRefusal({ reason }, locale) === PLATFORM_WORDS.common.failed[locale],
    ),
  );
  expect(unsaid).toEqual([]);
});
