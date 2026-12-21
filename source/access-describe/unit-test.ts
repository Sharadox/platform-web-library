import { expect, test } from "vitest";
import { describeAccess } from "@sharadox/platform-web-library/access-describe";

test("writes an access alternative as action:way, with its scope", () => {
  expect(describeAccess({ action: "job", way: "read" })).toBe("job:read");
  const scope = { name: "own" as const, apply: async (_database: unknown, input: unknown) => input };
  expect(describeAccess({ action: "own-work", way: "write", scope })).toBe("own-work:write (own)");
});
