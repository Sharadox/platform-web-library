import { expect, test, vi } from "vitest";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import { createFixtureScreen } from "../test-fixture/screen-fixture";

const page = { items: [{ id: "visit" }], nextCursor: null };
const EMPTY = { items: [], nextCursor: null };

test("a read the account may do is asked, with its input", async () => {
  const screen = { ...createFixtureScreen({ results: { "appointment-list": page } }), mayRead: async () => true };
  const read = vi.spyOn(screen, "read");
  expect(await readReached(screen, "appointment-list", { from: "2027-01-01" }, EMPTY)).toBe(page);
  expect(read).toHaveBeenCalledWith("appointment-list", { from: "2027-01-01" });
});

test("a read the account may not do is never asked: it holds its empty value at once", async () => {
  const screen = {
    ...createFixtureScreen({ results: { "appointment-list": page } }),
    mayRead: async (name: string) => name !== "appointment-list",
  };
  const read = vi.spyOn(screen, "read");
  expect(await readReached(screen, "appointment-list", {}, EMPTY)).toBe(EMPTY);
  expect(read).not.toHaveBeenCalled();
});

test("a screen that can't tell (a fixture's) reads; a refusal is marked handled for its section", async () => {
  const screen = createFixtureScreen({ results: { "appointment-list": page } });
  expect(await readReached(screen, "appointment-list", {}, EMPTY)).toBe(page);
  await expect(readReached(screen, "lead-list", {}, EMPTY)).rejects.toThrow("lead-list: no fixture result");
});
