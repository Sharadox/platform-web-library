import { expect, test, vi } from "vitest";
import { handled } from "@sharadox/platform-web-library/handled-promise";

test("a promise handed on is the same promise, its refusal never reported as unhandled", async () => {
  const unhandled = vi.fn();
  process.on("unhandledRejection", unhandled);
  const refused = handled(Promise.reject(new Error("refused")));
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(unhandled).not.toHaveBeenCalled();
  await expect(refused).rejects.toThrow("refused");
  process.off("unhandledRejection", unhandled);
});
