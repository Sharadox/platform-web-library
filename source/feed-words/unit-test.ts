import { expect, test } from "vitest";
import { FEED_WORDS, fillText } from "@sharadox/platform-web-library/feed-words";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** Every text of a words table, however deep. */
const textsOf = (table: object): PlatformText[] =>
  Object.values(table).flatMap((value: object) => ("en" in value ? [value as PlatformText] : textsOf(value)));

test("every feed and scan word is in English and Portuguese", () => {
  const texts = textsOf(FEED_WORDS);
  expect(texts.length).toBeGreaterThan(40);
  for (const text of texts) {
    expect(text.en.trim()).not.toBe("");
    expect(text.pt.trim()).not.toBe("");
  }
});

test("a text's places are filled in, each every time it shows", () => {
  expect(fillText(FEED_WORDS.blocker.material.supplier.subject, "en", { subject: "Linen Fabric" })).toBe(
    "Waiting for Linen Fabric From the Supplier",
  );
  expect(fillText({ en: "{a} and {a}, {b}", pt: "{a}" }, "en", { a: "x" })).toBe("x and x, {b}");
});
