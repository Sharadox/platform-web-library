import { expect, test } from "vitest";
import { STOCK_ACCESS } from "@sharadox/platform-web-library/stock-access";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";

test("every way that shows a part of the Stock area is one the platform declares", () => {
  const declared = new Set(
    PLATFORM_ACTIONS.flatMap((action) => Object.keys(action.ways).map((way) => `${action.identifier}:${way}`)),
  );
  for (const ways of Object.values(STOCK_ACCESS))
    for (const { action, way } of ways) expect(declared.has(`${action}:${way}`), `${action}:${way}`).toBe(true);
});
