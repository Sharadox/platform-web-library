import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { createTestAccountDatabase } from "@sharadox/account-web-library/test-database";
import type { MemoryDatabase } from "@sharadox/database-web-library/memory-database/type";
import { migratePlatform } from "@sharadox/platform-web-library/platform-migrate";
import { PLATFORM_LIBRARIES } from "@sharadox/platform-web-library/platform-library";
import { WORK_OUTSIDE_REFERENCES } from "@sharadox/work-web-library/work-migration";
import { STOCK_OUTSIDE_REFERENCES } from "@sharadox/stock-web-library/stock-migration";
import { PAYMENT_OUTSIDE_REFERENCES } from "@sharadox/payment-web-library/payment-migration";
import { INVOICE_OUTSIDE_REFERENCES } from "@sharadox/invoice-web-library/invoice-migration";
import { REFERRAL_OUTSIDE_REFERENCES } from "@sharadox/referral-web-library/referral-migration";
import { SCHEDULE_OUTSIDE_REFERENCES } from "@sharadox/schedule-web-library/schedule-migration";
import { LEAD_OUTSIDE_REFERENCES } from "@sharadox/lead-web-library/lead-migration";
import { PLATFORM_OUTSIDE_KEYS, PLATFORM_TABLES } from "@sharadox/platform-web-library/platform-migration";

let memory: MemoryDatabase<object>;
let applied: string[];

beforeAll(async () => {
  memory = (await createTestAccountDatabase()) as unknown as MemoryDatabase<object>;
  applied = await migratePlatform(memory.database);
});
afterAll(() => memory.close());

test("applies every library's migrations, then the platform's own, each named after its library", async () => {
  const libraries = [...new Set(applied.map((name) => name.split("/")[0]))];
  expect(libraries).toEqual(PLATFORM_LIBRARIES.map((library) => library.name));
  expect(applied).toContain("party/0001-party");
  expect(applied).toContain("file/0001-file");
  expect(applied.at(-1)?.startsWith("platform/")).toBe(true);
});

test("running it again applies nothing and leaves the search path as it was", async () => {
  await sql`select set_config('search_path', 'account, public', false)`.execute(memory.database);
  expect(await migratePlatform(memory.database)).toEqual([]);
  const { rows } = await sql<{ path: string }>`select current_setting('search_path') as path`.execute(memory.database);
  expect(rows[0]!.path).toBe("account, public");
});

test("records each library's migrations in its own table in the schema", async () => {
  for (const library of PLATFORM_LIBRARIES) {
    const { rows } = await sql<{ count: number }>`select count(*)::int as count from ${sql.table(
      `platform.${library.table}`,
    )}`.execute(memory.database);
    expect(rows[0]!.count).toBeGreaterThan(0);
  }
});

test("makes every platform table", async () => {
  const { rows } = await sql<{ name: string }>`select table_name as name from information_schema.tables
    where table_schema = 'platform'`.execute(memory.database);
  const names = new Set(rows.map((row) => row.name));
  for (const table of PLATFORM_TABLES) expect(names, table).toContain(table);
});

test("adds a foreign key for every column the domain libraries name by id only, with the delete rule they ask", async () => {
  const outside = [
    ...WORK_OUTSIDE_REFERENCES,
    ...STOCK_OUTSIDE_REFERENCES,
    ...PAYMENT_OUTSIDE_REFERENCES,
    ...INVOICE_OUTSIDE_REFERENCES,
    ...REFERRAL_OUTSIDE_REFERENCES,
    ...SCHEDULE_OUTSIDE_REFERENCES,
    ...LEAD_OUTSIDE_REFERENCES,
  ];
  const { rows } = await sql<{ source: string; column: string; target: string; rule: string }>`
    select source.relname as source, attribute.attname as column, target.relname as target,
      key.confdeltype as rule
    from pg_constraint key
    join pg_class source on source.oid = key.conrelid
    join pg_class target on target.oid = key.confrelid
    join pg_attribute attribute on attribute.attrelid = key.conrelid and attribute.attnum = key.conkey[1]
    where key.contype = 'f' and source.relnamespace = 'platform'::regnamespace`.execute(memory.database);
  for (const reference of outside) {
    const key = rows.find((row) => row.source === reference.table && row.column === reference.column);
    expect(key, `${reference.table}.${reference.column}`).toBeDefined();
    expect(key!.target).toBe(reference.references);
    const declared = PLATFORM_OUTSIDE_KEYS.find(
      (candidate) => candidate.table === reference.table && candidate.column === reference.column,
    )!;
    expect(key!.rule).toBe(declared.onDelete === "restrict" ? "r" : "c");
    if ("onDelete" in reference && reference.onDelete) expect(declared.onDelete).toBe(reference.onDelete);
  }
  expect(PLATFORM_OUTSIDE_KEYS).toHaveLength(outside.length);
});
