import { expect, test, vi } from "vitest";
import {
  JobReadRefusal,
  quiet,
  readJobStatesPage,
  readPartyNames,
  readThrough,
} from "@sharadox/platform-web-library/job-read";
import type { JobRead } from "@sharadox/platform-web-library/job-read/type";

const job = (id: string, number = id) => ({ id, number }) as never;

test("reads through the site's action: the result, or a rejection with the reason", async () => {
  const perform = vi.fn(async (name: string) => (name === "job-read" ? { result: { id: "j1" } } : { reason: "scope" }));
  const read = readThrough(perform);
  await expect(read("job-read", { jobId: "j1" })).resolves.toEqual({ id: "j1" });
  expect(perform).toHaveBeenCalledWith("job-read", { jobId: "j1" });
  const refused = await read("job-delete").catch((error: unknown) => error);
  expect(refused).toBeInstanceOf(JobReadRefusal);
  expect(refused).toMatchObject({ reason: "scope", name: "JobReadRefusal", message: "job-delete: scope" });
});

test("pages several states together: each state's first page at once, then each on to its end", async () => {
  const pages: Record<string, { items: never[]; nextCursor: string | null }> = {
    "accepted:": { items: [job("a1")], nextCursor: "c:1" },
    "accepted:c:1": { items: [job("a2")], nextCursor: null },
    "booked:": { items: [job("b1")], nextCursor: "d" },
    "booked:d": { items: [job("b2")], nextCursor: null },
    "delivered:": { items: [job("d1")], nextCursor: null },
  };
  const read = vi.fn(
    async (_name: string, input: { state: string; cursor?: string }) => pages[`${input.state}:${input.cursor ?? ""}`],
  );
  const states = ["accepted", "booked", "delivered"] as const;
  const first = await readJobStatesPage(read as unknown as JobRead, states);
  expect(first.items).toEqual([job("a1"), job("b1"), job("d1")]);
  expect(read).toHaveBeenCalledTimes(3);
  const second = await readJobStatesPage(read as unknown as JobRead, states, first.nextCursor);
  expect(second).toEqual({ items: [job("a2"), job("b2")], nextCursor: null });
  expect(read).toHaveBeenLastCalledWith("job-list", { state: "booked", cursor: "d" });
  expect(read).toHaveBeenCalledTimes(5);
});

test("names parties once each, leaving out those refused", async () => {
  const read = vi.fn(async (_name: string, { partyId }: { partyId: string }) => {
    if (partyId === "hidden") throw new Error("scope");
    return { id: partyId, name: `Name of ${partyId}` };
  });
  await expect(readPartyNames(read as unknown as JobRead, ["p1", "p1", "hidden", "p2"])).resolves.toEqual({
    p1: "Name of p1",
    p2: "Name of p2",
  });
  expect(read).toHaveBeenCalledTimes(3);
});

test("quiet keeps a promise's answer and keeps its refusal from going unhandled", async () => {
  const refused = Promise.reject(new Error("refused"));
  expect(quiet(refused)).toBe(refused);
  await expect(refused).rejects.toThrow("refused");
  await expect(quiet(Promise.resolve(3))).resolves.toBe(3);
});
