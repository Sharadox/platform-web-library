import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { createParty } from "@sharadox/party-web-library/party-create";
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
let readCaller: (identifier: string) => Promise<Access>;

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
  readCaller = (identifier) => read(identifier, ["installer"]);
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

// A page asks only what the account may read (a refused read sent with the page is an error logged on every visit):
// the screen tells, from the operation's own access alternatives in the registry, whether any is the account's.
test("a screen says whether the account may read an operation: any of its access alternatives, scopes aside", async () => {
  const perform = async () => ({ result: null });
  const installer = createPlatformScreen({ server: test_.server, registry, access: worker, locale: "en", perform });
  // `appointment-list` is `appointment:read`; `task-visit-list` too; `lead-list` is `lead:read`.
  expect(await installer.mayRead!("appointment-list")).toBe(true);
  expect(await installer.mayRead!("lead-list")).toBe(false);
  // The workshop's tasks: `assigned-task:read`, one of `task-list`'s alternatives.
  expect(await installer.mayRead!("task-list")).toBe(true);
  // A client's own work: every account's Index Role (`own-work:read`), scoped to its Parties.
  expect(await installer.mayRead!("job-read")).toBe(true);
  // An operation the registry doesn't know, and a signed-out visitor: never.
  expect(await installer.mayRead!("nothing-read")).toBe(false);
  const signedOut = createPlatformScreen({ server: test_.server, registry, access: null, locale: "en", perform });
  expect(await signedOut.mayRead!("job-list")).toBe(false);
  // An email link's operation has no access alternatives: its token is the proof, signed in or not.
  expect(await signedOut.mayRead!("document-link-read")).toBe(true);
});

/** Counts the queries sent to the database while `work` runs, by their text. */
async function countQueries(work: () => Promise<unknown>): Promise<string[]> {
  const sent: string[] = [];
  let prototype = Object.getPrototypeOf(test_.server.database.getExecutor()) as Record<string, unknown> | null;
  while (prototype && !Object.hasOwn(prototype, "executeQuery")) prototype = Object.getPrototypeOf(prototype);
  const original = prototype!.executeQuery as (...input: unknown[]) => unknown;
  prototype!.executeQuery = function (this: unknown, ...input: unknown[]) {
    sent.push((input[0] as { sql: string }).sql);
    return original.apply(this, input);
  };
  try {
    await work();
  } finally {
    prototype!.executeQuery = original;
  }
  return sent;
}

// A page reads many things at once with one Access: who calls and what they may do are asked once per page, not
// once per read (a job's page read the account system some 400 times, each a round trip to the database).
test("a screen's reads and ways ask the account system who calls, and each way, once for the whole page", async () => {
  const perform = async () => ({ result: null });
  const screen = createPlatformScreen({ server: test_.server, registry, access: owner, locale: "en", perform });
  const sent = await countQueries(() =>
    Promise.all([
      screen.read("job-list", {}),
      screen.read("job-list", { state: "draft" }),
      screen.read("party-list", { role: "client" }),
      screen.may("job", "read"),
      screen.may("job", "write"),
      screen.may("job", "write"),
    ]),
  );
  const callers = sent.filter((text) => /from "application" where lower\(identifier\)/.test(text));
  expect(callers).toHaveLength(1);
  const ways = sent.filter((text) => text.includes('"sub_application"."parent_application_id"'));
  // job:read (two reads and a may share it), party-list's own way, and job:write once.
  expect(ways.length).toBeLessThanOrEqual(3);
  // A new page (a new screen) asks again: nothing is kept between requests.
  const next = createPlatformScreen({ server: test_.server, registry, access: owner, locale: "en", perform });
  const again = await countQueries(() => next.read("job-list", {}));
  expect(again.filter((text) => /from "application" where lower\(identifier\)/.test(text))).toHaveLength(1);
});

test("a screen given the request's memory shares it (the menu and the page ask each way once)", async () => {
  const { createPlatformCallMemory } = await import("@sharadox/platform-web-library/platform-call-memory");
  const memory = createPlatformCallMemory();
  const perform = async () => ({ result: null });
  const screen = createPlatformScreen({ server: test_.server, registry, access: owner, locale: "en", perform, memory });
  expect(await screen.may("job", "read")).toBe(true);
  expect(memory.ways.has("job:read")).toBe(true);
});

test("a screen writes document numbers in the configuration's numbering style, the full name unless told", () => {
  const perform = async () => ({ result: null });
  const named = createPlatformScreen({ server: test_.server, registry, access: owner, locale: "pt", perform });
  expect(named.numberingStyle).toBe("name");
  const configuration = test_.server.configuration;
  const coded = createPlatformScreen({
    server: {
      ...test_.server,
      configuration: {
        ...configuration,
        quotation: { ...configuration.quotation, numbering: { ...configuration.quotation.numbering, style: "code" } },
      },
    },
    registry,
    access: owner,
    locale: "pt",
    perform,
  });
  expect(coded.numberingStyle).toBe("code");
  const { style, ...unstyled } = configuration.quotation.numbering;
  void style;
  const plain = createPlatformScreen({
    server: {
      ...test_.server,
      configuration: { ...configuration, quotation: { ...configuration.quotation, numbering: unstyled } },
    },
    registry,
    access: owner,
    locale: "en",
    perform,
  });
  expect(plain.numberingStyle).toBe("name");
});

test("a screen says whether the account is linked to a client Party: never signed out, unlinked or a referrer only", async () => {
  const perform = async () => ({ result: null });
  const screenOf = (access: Access | null) =>
    createPlatformScreen({ server: test_.server, registry, access, locale: "en", perform });
  const partyOf = (name: string, roles: ("client" | "referrer")[]) =>
    createParty(test_.platform.database, { name, kind: "person", roles });
  const link = (partyId: string, access: Access) =>
    test_.platform.database
      .insertInto("party_account")
      .values({ party_id: partyId, account_id: access.accountId })
      .execute();
  expect(await screenOf(null).linkedClient()).toBe(false);
  expect(await screenOf(owner).linkedClient()).toBe(false);
  await link(await partyOf("Rita", ["client"]), worker);
  const linked = screenOf(worker);
  expect(await linked.linkedClient()).toBe(true);
  // Asked once a page.
  expect(linked.linkedClient()).toBe(linked.linkedClient());
  const referrer = await readCaller("referrer-only");
  await link(await partyOf("Referrer", ["referrer"]), referrer);
  expect(await screenOf(referrer).linkedClient()).toBe(false);
});
