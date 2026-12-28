import { expect, test, vi } from "vitest";
import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";

test("each Party's name once, by its id; a Party the account can't read is left out", async () => {
  const read = vi.fn(async (_name: string, input: unknown) => {
    const { partyId } = input as { partyId: string };
    if (partyId === "hidden") throw new Error("refused");
    return { id: partyId, name: `Name of ${partyId}` };
  });
  expect(await readPartyNames({ read } as never, ["a", "b", "a", "hidden"])).toEqual({
    a: "Name of a",
    b: "Name of b",
  });
  expect(read).toHaveBeenCalledTimes(3);
  expect(read).toHaveBeenCalledWith("party-read", { partyId: "a" });
});

test("no ids: no reads", async () => {
  const read = vi.fn();
  expect(await readPartyNames({ read } as never, [])).toEqual({});
  expect(read).not.toHaveBeenCalled();
});
