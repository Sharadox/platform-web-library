import { expect, test } from "vitest";
import { createPlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory";

test("a new memory knows nothing yet, and each is its own", () => {
  const memory = createPlatformCallMemory();
  expect(memory.caller).toBeUndefined();
  expect(memory.ways.size).toBe(0);
  expect(createPlatformCallMemory().ways).not.toBe(memory.ways);
});
