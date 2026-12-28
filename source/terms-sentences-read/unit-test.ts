import { expect, test } from "vitest";
import { readTermsSentences } from "@sharadox/platform-web-library/terms-sentences-read";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";

const documents = {
  ...EXAMPLE_PLATFORM_CONFIGURATION.documents,
  previousTerms: [{ version: "2026-01", placeholder: false, texts: { pt: ["Antes."] } }],
};

test("reads a version's sentences in a language, current or earlier", () => {
  expect(readTermsSentences(documents, "2026-12-placeholder", "en")?.[0]).toMatch(/^The quotation is considered/);
  expect(readTermsSentences(documents, "2026-01", "pt")).toEqual(["Antes."]);
});

test("reads nothing for a version or a language the configuration doesn't have", () => {
  expect(readTermsSentences(documents, "2026-01", "en")).toBeNull();
  expect(readTermsSentences(documents, "2025-01", "pt")).toBeNull();
  expect(readTermsSentences(EXAMPLE_PLATFORM_CONFIGURATION.documents, "2025-01", "pt")).toBeNull();
});
