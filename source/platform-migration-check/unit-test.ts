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
  expect(pending.at(-1)).toBe("platform/0008-item-type-material");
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
