import { expect, test } from "vitest";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";

test("the same promise, its rejection still there for whoever reads it, but never unhandled", async () => {
  const refused = Promise.reject(new Error("refused"));
  expect(handleRejection(refused)).toBe(refused);
  await expect(refused).rejects.toThrow("refused");
});
