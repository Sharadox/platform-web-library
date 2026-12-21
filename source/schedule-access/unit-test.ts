import { expect, test } from "vitest";
import { SCHEDULE_ACCESS } from "@sharadox/platform-web-library/schedule-access";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";

test("every way that shows a part of the Schedule area is one the platform declares", () => {
  const declared = new Set(
    PLATFORM_ACTIONS.flatMap((action) => Object.keys(action.ways).map((way) => `${action.identifier}:${way}`)),
  );
  for (const ways of Object.values(SCHEDULE_ACCESS))
    for (const { action, way } of ways) expect(declared.has(`${action}:${way}`), `${action}:${way}`).toBe(true);
});
