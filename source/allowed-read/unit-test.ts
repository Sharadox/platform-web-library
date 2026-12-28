import { expect, test, vi } from "vitest";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";

test("an allowed part reads, and its refusal reaches its section (marked handled, so never reported unhandled)", async () => {
  expect(await readAllowed(Promise.resolve(true), async () => ["visit"], [])).toEqual(["visit"]);
  const refused = readAllowed(Promise.resolve(true), () => Promise.reject(new Error("scope")), []);
  await expect(refused).rejects.toThrow("scope");
});

test("a part the account can't see never asks: it holds its empty value at once", async () => {
  const read = vi.fn(async () => ["visit"]);
  expect(await readAllowed(Promise.resolve(false), read, [])).toEqual([]);
  expect(await readAllowed(false, read, null)).toBeNull();
  expect(read).not.toHaveBeenCalled();
});
