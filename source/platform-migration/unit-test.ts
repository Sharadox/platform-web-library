import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { createPlatformMigrations } from "@sharadox/platform-web-library/platform-migration";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
let partyId: string;

beforeAll(async () => {
  platform = await createTestPlatform();
  partyId = await inTransaction(platform.database, async (transaction) => {
    const { id } = await transaction
      .insertInto("party")
      .values({ name: "Ana" })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("party_person").values({ party_id: id }).execute();
    return id;
  });
});
afterAll(() => platform.close());

const refusal = (work: () => Promise<unknown>) =>
  work().then(
    () => null,
    (error: { code?: string }) => error.code,
  );

test("refuses names that aren't plain identifiers", () => {
  expect(() => createPlatformMigrations({ schema: "Platform" })).toThrow();
  expect(() => createPlatformMigrations({ actorTable: "account.application account" })).toThrow();
  expect(createPlatformMigrations().map((migration) => migration.name)).toEqual([
    "0001-configuration",
    "0002-link",
    "0003-outside-key",
    "0004-backup-grant",
    "0005-work-type",
    "0006-task-blocked",
    "0007-message",
    "0008-refund-invoice",
    "0009-item-type-material",
  ]);
});

test("a client named by a job can't be deleted (RESTRICT), and a job needs a real client", async () => {
  const job = await platform.database
    .insertInto("job")
    .values({ client_party_id: partyId, number: "EX-1", title: "Sofa" })
    .returning("id")
    .executeTakeFirstOrThrow();
  expect(await refusal(() => platform.database.deleteFrom("party").where("id", "=", partyId).execute())).toBe("23001");
  expect(
    await refusal(() =>
      platform.database
        .insertInto("job")
        .values({ client_party_id: "0190a4c2-7b1e-7000-8000-000000000000", number: "EX-2", title: "Ghost" })
        .execute(),
    ),
  ).toBe("23503");
  await platform.database.deleteFrom("job").where("id", "=", job.id).execute();
});

test("a job's referral arrived in exactly one way, and a file is used by one thing at most", async () => {
  const { rows } = await sql<{ name: string }>`select tgname as name from pg_trigger
    where tgname in ('job_referral_type', 'file_use_type', 'payment_schedule_step_moment', 'document_link_type')
    order by tgname`.execute(platform.database);
  expect(rows.map((row) => row.name)).toEqual([
    "document_link_type",
    "job_referral_type",
    "payment_schedule_step_moment",
  ]);
  const step = (moments: string[]) =>
    inTransaction(platform.database, async (transaction) => {
      const { id } = await transaction
        .insertInto("payment_schedule_step")
        .values({ key: `step-${moments.length}`, basis_points: 5000, position: 0 })
        .returning("id")
        .executeTakeFirstOrThrow();
      for (const moment of moments)
        await sql`insert into ${sql.table(`payment_schedule_step_${moment}`)} (payment_schedule_step_id) values (${id})`.execute(
          transaction,
        );
    });
  expect(await refusal(() => step([]))).toBe("23514");
  expect(await refusal(() => step(["at_acceptance", "on_delivery"]))).toBe("23514");
  expect(await refusal(() => step(["at_acceptance"]))).toBeNull();
});

test("a work type is a kebab-case identifier once, and links task types and staff members once each", async () => {
  const { database } = platform;
  const { id: workTypeId } = await database
    .insertInto("work_type")
    .values({ identifier: "upholstery" })
    .returning("id")
    .executeTakeFirstOrThrow();
  expect(await refusal(() => database.insertInto("work_type").values({ identifier: "upholstery" }).execute())).toBe(
    "23505",
  );
  expect(await refusal(() => database.insertInto("work_type").values({ identifier: "Sewing" }).execute())).toBe(
    "23514",
  );
  const { id: taskTypeId } = await database
    .insertInto("task_type")
    .values({ identifier: "foam-test" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const { id: staffMemberId } = await database
    .insertInto("staff_member")
    .values({ name: "Nilson" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const link = { work_type_id: workTypeId, task_type_id: taskTypeId };
  await database.insertInto("work_type_task_type").values(link).execute();
  expect(await refusal(() => database.insertInto("work_type_task_type").values(link).execute())).toBe("23505");
  await database
    .insertInto("work_type_staff_member")
    .values({ work_type_id: workTypeId, staff_member_id: staffMemberId })
    .execute();
  await database.deleteFrom("work_type").where("id", "=", workTypeId).execute();
  expect(await database.selectFrom("work_type_task_type").select("id").execute()).toEqual([]);
  expect(await database.selectFrom("work_type_staff_member").select("id").execute()).toEqual([]);
  await database.deleteFrom("task_type").where("id", "=", taskTypeId).execute();
  await database.deleteFrom("staff_member").where("id", "=", staffMemberId).execute();
});

test("a message is for exactly one audience, its error is kept short, and it is sent once", async () => {
  const message = (audiences: string[]) =>
    inTransaction(platform.database, async (transaction) => {
      const { id } = await transaction
        .insertInto("message")
        .values({ identifier: "job-ready", subject_id: partyId })
        .returning("id")
        .executeTakeFirstOrThrow();
      for (const audience of audiences)
        await sql`insert into ${sql.table(`message_${audience}`)} (message_id) values (${id})`.execute(transaction);
      return id;
    });
  expect(await refusal(() => message([]))).toBe("23514");
  expect(await refusal(() => message(["client", "staff"]))).toBe("23514");
  const id = await message(["referrer"]);
  await platform.database.insertInto("message_sent").values({ message_id: id }).execute();
  expect(await refusal(() => platform.database.insertInto("message_sent").values({ message_id: id }).execute())).toBe(
    "23505",
  );
  expect(
    await refusal(() =>
      platform.database.insertInto("message_send_failed").values({ message_id: id, error_text: "" }).execute(),
    ),
  ).toBe("23514");
  expect(
    await refusal(() =>
      platform.database.insertInto("message").values({ identifier: "Job Ready", subject_id: partyId }).execute(),
    ),
  ).toBe("23514");
  await platform.database.deleteFrom("message").where("id", "=", id).execute();
});

test("an item type's usual material keeps its place once, and whether it is required and its SKU once each", async () => {
  const { id: taxRateId } = await platform.database
    .insertInto("tax_rate")
    .values({ identifier: "standard", basis_points: 2300 })
    .returning("id")
    .executeTakeFirstOrThrow();
  const itemTypeId = await inTransaction(platform.database, async (transaction) => {
    const { id } = await transaction
      .insertInto("item_type")
      .values({ identifier: "blind", tax_rate_id: taxRateId })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("item_type_withdrawal_service").values({ item_type_id: id }).execute();
    await transaction.insertInto("item_type_unit_piece").values({ item_type_id: id }).execute();
    return id;
  });
  const { id } = await platform.database
    .insertInto("item_type_material")
    .values({ item_type_id: itemTypeId, position: 0 })
    .returning("id")
    .executeTakeFirstOrThrow();
  expect(
    await refusal(() =>
      platform.database.insertInto("item_type_material").values({ item_type_id: itemTypeId, position: 0 }).execute(),
    ),
  ).toBe("23505");
  await platform.database.insertInto("item_type_material_required").values({ item_type_material_id: id }).execute();
  await platform.database
    .insertInto("item_type_material_stock_item")
    .values({ item_type_material_id: id, sku: "LIN-NAT" })
    .execute();
  expect(
    await refusal(() =>
      platform.database
        .insertInto("item_type_material_stock_item")
        .values({ item_type_material_id: id, sku: "VEL-EM" })
        .execute(),
    ),
  ).toBe("23505");
  expect(
    await refusal(() =>
      platform.database.insertInto("item_type_material").values({ item_type_id: itemTypeId, position: -1 }).execute(),
    ),
  ).toBe("23514");
  await platform.database.deleteFrom("item_type").where("id", "=", itemTypeId).execute();
  expect(await platform.database.selectFrom("item_type_material_stock_item").selectAll().execute()).toEqual([]);
});
