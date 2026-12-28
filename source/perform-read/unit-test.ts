import { expect, test } from "vitest";
import { performRead } from "@sharadox/platform-web-library/perform-read";

test("reads through the site's action: the result, or a rejection naming the refusal's reason", async () => {
  const perform = async (name: string, input?: unknown) =>
    name === "party-list" ? { result: { items: [input], nextCursor: null } } : { reason: "authorization" };
  expect(await performRead(perform, "party-list", { role: "client" })).toEqual({
    items: [{ role: "client" }],
    nextCursor: null,
  });
  await expect(performRead(perform, "lead-list")).rejects.toThrow("lead-list: authorization");
});
