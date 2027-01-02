import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** The repository's `llms.txt`, for language models and agents (written by `documentation-generate`). */
const text = readFileSync(new URL("../../llms.txt", import.meta.url), "utf8");

test("keeps every line of llms.txt short enough to read", () => {
  for (const line of text.split("\n")) expect(line.length, line.slice(0, 80)).toBeLessThanOrEqual(1500);
});
