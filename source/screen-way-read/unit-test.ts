import { expect, test } from "vitest";
import { readScreenWays } from "@sharadox/platform-web-library/screen-way-read";
import { createFixtureScreen } from "../test-fixture/screen-fixture";

test("each control is allowed when any one of its ways is", async () => {
  const screen = createFixtureScreen({ denied: ["stock:write", "supplier-order:create"] });
  expect(
    await readScreenWays(screen, {
      move: [{ action: "stock", way: "write" }],
      order: [{ action: "supplier-order", way: "create" }],
      arrival: [
        { action: "stock", way: "write" },
        { action: "supplier-order", way: "write" },
      ],
      nothing: [],
    }),
  ).toEqual({ move: false, order: false, arrival: true, nothing: false });
});
