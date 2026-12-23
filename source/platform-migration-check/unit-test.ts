import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { createTestAccountDatabase } from "@sharadox/account-web-library/test-database";
import type { MemoryDatabase } from "@sharadox/database-web-library/memory-database/type";
import { migratePlatform } from "@sharadox/platform-web-library/platform-migrate";
import { checkPlatformMigrations } from "@sharadox/platform-web-library/platform-migration-check";

let memory: MemoryDatabase<object>;

beforeAll(async () => {
  memory = (await createTestAccountDatabase()) as unknown as MemoryDatabase<object>;
});
afterAll(() => memory.close());

test("before the first migration everything is pending and nothing is unknown, and nothing is made", async () => {
  const { pending, unknown } = await checkPlatformMigrations(memory.database);
  expect(pending).toContain("party/0001-party");
  expect(pending).toContain("file/0001-file");
  expect(pending.at(-1)).toBe("platform/0009-item-type-material");
  expect(unknown).toEqual([]);
  const { rows } = await sql<{ found: string | null }>`select to_regnamespace('platform')::text as found`.execute(
    memory.database,
  );
  expect(rows[0]!.found).toBeNull();
});

test("once migrated nothing is pending; a record this code doesn't know is unknown", async () => {
  await migratePlatform(memory.database);
  expect(await checkPlatformMigrations(memory.database)).toEqual({ pending: [], unknown: [] });
  await sql`insert into platform.work_migration (name, checksum) values ('0099-newer', 'x')`.execute(memory.database);
  expect(await checkPlatformMigrations(memory.database)).toEqual({ pending: [], unknown: ["work/0099-newer"] });
});

test("reads another schema when told", async () => {
  const { pending } = await checkPlatformMigrations(memory.database, { schema: "shop" });
  expect(pending).toContain("platform/0001-configuration");
});

// Every server start checks the migrations before it answers: one statement per library's table and one per its
// records was 22 round trips to the database, one after the other.
test("checks every library's records in two statements", async () => {
  const sent: string[] = [];
  let prototype = Object.getPrototypeOf(memory.database.getExecutor()) as Record<string, unknown> | null;
  while (prototype && !Object.hasOwn(prototype, "executeQuery")) prototype = Object.getPrototypeOf(prototype);
  const original = prototype!.executeQuery as (...input: unknown[]) => unknown;
  prototype!.executeQuery = function (this: unknown, ...input: unknown[]) {
    sent.push((input[0] as { sql: string }).sql);
    return original.apply(this, input);
  };
  try {
    expect((await checkPlatformMigrations(memory.database)).pending).toEqual([]);
  } finally {
    prototype!.executeQuery = original;
  }
  expect(sent.length).toBeLessThanOrEqual(2);
});
