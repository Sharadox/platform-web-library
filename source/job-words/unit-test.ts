import { expect, test } from "vitest";
import { configurationName, JOB_WORDS } from "@sharadox/platform-web-library/job-words";

test("every text is in both languages and nothing is empty", () => {
  const texts = (group: object): { en: string; pt: string }[] =>
    Object.values(group).flatMap((value) => ("en" in value ? [value as { en: string; pt: string }] : texts(value)));
  const all = texts(JOB_WORDS);
  expect(all.length).toBeGreaterThan(50);
  for (const text of all) {
    expect(text.en.trim(), JSON.stringify(text)).not.toBe("");
    expect(text.pt.trim(), JSON.stringify(text)).not.toBe("");
  }
});

test("a configuration identifier is named by the configuration's words, else by itself", () => {
  const words = { "platform.item_type.sofa": "Sofa" };
  expect(configurationName(words, "item_type", "sofa")).toBe("Sofa");
  expect(configurationName(words, "item_type", "armchair")).toBe("armchair");
});
