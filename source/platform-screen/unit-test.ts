import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import {
  createPlatformScreen,
  performPlatformOperation,
  PlatformScreenRefusal,
} from "@sharadox/platform-web-library/platform-screen";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let registry: PlatformRegistry;
let owner: Access;
let worker: Access;

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    words: { pt: { "platform.task_type.sewing": "Costura" } },
  });
  registry = createPlatformRegistry(test_.server, { roleIds: test_.roleIds });
  const read = async (identifier: string, roles: string[]) => {
    const caller = await test_.createCaller(identifier, { roles });
    return (await onAccountPath(test_.platform.database, (database) =>
      readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
    ))!;
  };
  owner = await read("office", ["administration"]);
  worker = await read("worker", ["installer"]);
});
afterAll(() => test_.close());

test("performs an operation with the Access: its result once done, else its reason", async () => {
  const done = await performPlatformOperation({
    server: test_.server,
    registry,
    access: owner,
    name: "party-create",
    input: { name: "Eva", kind: "person", roles: ["client"] },
  });
  expect(done).toEqual({ result: { partyId: expect.any(String) } });
  expect(
    await performPlatformOperation({
      server: test_.server,
      registry,
      access: worker,
      name: "party-create",
      input: { name: "Rui", kind: "person", roles: ["client"] },
    }),
  ).toEqual({ reason: "authorization" });
});

test("a screen's times reach the operation as the API's JSON would carry them (a Date as its ISO text)", async () => {
  // The site's action hands the operation the browser's Dates as they are; an agent's JSON carries their ISO text.
  expect(
    await performPlatformOperation({
      server: test_.server,
      registry,
      access: worker,
      name: "appointment-update",
      input: {
        appointmentId: "0195f2a4-0000-7000-8000-000000000001",
        startsAt: new Date("2027-03-01T09:00:00Z"),
        endsAt: new Date("2027-03-01T11:00:00Z"),
      },
    }),
  ).toEqual({ reason: "appointment-missing" });
});

test("a screen reads through the registry and rejects what is refused", async () => {
  const perform = async () => ({ result: null });
  const screen = createPlatformScreen({ server: test_.server, registry, access: owner, locale: "pt", perform });
  expect(screen.locale).toBe("pt");
  expect(screen.perform).toBe(perform);
  expect(screen.words).toEqual({ "platform.task_type.sewing": "Costura" });
  await expect(screen.read("job-list", {})).resolves.toEqual({ items: [], nextCursor: null });
  const refused = createPlatformScreen({ server: test_.server, registry, access: null, locale: "en", perform });
  expect(refused.words).toEqual({});
  const error = await refused.read("job-list").catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(PlatformScreenRefusal);
  expect(error).toMatchObject({ reason: "access", message: "job-list: access" });
});

test("a screen says whether the account may do a way", async () => {
  const perform = async () => ({ result: null });
  const screen = createPlatformScreen({ server: test_.server, registry, access: worker, locale: "en", perform });
  expect(await screen.may("appointment", "write")).toBe(true);
  expect(await screen.may("job", "create")).toBe(false);
});
