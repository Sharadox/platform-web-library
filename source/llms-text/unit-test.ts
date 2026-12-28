import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** The repository's `llms.txt`, for language models and agents. */
const text = readFileSync(new URL("../../llms.txt", import.meta.url), "utf8");

/** A list line's entries, split at the commas and semicolons outside parentheses. */
function entriesOf(line: string): string[] {
  const entries: string[] = [];
  let depth = 0;
  let current = "";
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]!;
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (depth === 0 && (character === "," || character === ";") && line[index + 1] === " ") {
      entries.push(current);
      current = "";
      index += 1;
      continue;
    }
    current += character;
  }
  return [...entries, current];
}

test("names each module once in llms.txt", () => {
  const heads = text
    .split("\n")
    .filter((line) => line.startsWith("- ") && line.includes(": `"))
    .flatMap((line) => entriesOf(line.slice(line.indexOf(": ") + 2)))
    .map((entry) => /`([^`]+)`/.exec(entry)?.[1])
    .filter((head): head is string => head !== undefined);
  const repeated = heads.filter((head, index) => heads.indexOf(head) !== index);
  expect([...new Set(repeated)]).toEqual([]);
});

test("keeps every line of llms.txt short enough to read", () => {
  for (const line of text.split("\n")) expect(line.length, line.slice(0, 80)).toBeLessThanOrEqual(1500);
});
