import { expect, test } from "vitest";
import {
  sectionTitle,
  WORK_AREA_WORDS,
  WORK_JOB_SECTIONS,
  WORK_SECTIONS,
} from "@sharadox/platform-web-library/work-area-words";

test("the sections' titles, in each language", () => {
  expect(sectionTitle(WORK_SECTIONS, "to-do", "pt")).toBe("Por Fazer");
  expect(sectionTitle(WORK_JOB_SECTIONS, "document", "en")).toBe("Documents");
  expect(WORK_SECTIONS.map((section) => section.key)).toEqual(["to-do", "active", "past", "quotation"]);
});

/** Every text of the words, with where it is. */
function texts(value: unknown, path: string): [string, unknown][] {
  if (value && typeof value === "object" && "en" in value && "pt" in value) return [[path, value]];
  return Object.entries(value as object).flatMap(([key, inner]) => texts(inner, `${path}.${key}`));
}

test("every text is in both languages, never empty", () => {
  for (const [path, text] of texts(WORK_AREA_WORDS, "words")) {
    const { en, pt } = text as { en: string | string[]; pt: string | string[] };
    expect(en.length, path).toBeGreaterThan(0);
    expect(pt.length, path).toBe(Array.isArray(en) ? en.length : pt.length);
    expect(pt.length, path).toBeGreaterThan(0);
  }
});

test("the Payments section's description speaks of this job only, as it lists only this job's payments", () => {
  expect(WORK_AREA_WORDS.description.payment.en).toBe("What you have paid for this job and what is still to pay.");
  expect(WORK_AREA_WORDS.description.payment.pt).toBe("O que já pagou por este trabalho e o que ainda falta pagar.");
});
