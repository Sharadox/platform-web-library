import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { removeFiles } from "@sharadox/file-web-library/file-delete";
import { uploadKey } from "@sharadox/file-web-library/file-key";
import { deleteFileObjects } from "@sharadox/file-web-library/file-object-delete";
import { deleteUnusedAddresses } from "@sharadox/party-web-library/address-unused-delete";
import { PLATFORM_LIBRARIES } from "@sharadox/platform-web-library/platform-library";
import { PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import { seedPlatform } from "@sharadox/platform-web-library/platform-seed";
import { writePlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration-write";
import { deleteUnusedRows } from "@sharadox/platform-web-library/unused-row-delete";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformReset } from "@sharadox/platform-web-library/platform-reset/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The tables a reset doesn't empty: what `preparePlatform` writes from the configuration (written again from it once
 * the data is gone, staff's edits forgotten), the terms' versions, and the addresses (deleted after, when nothing
 * uses them).
 */
export const PLATFORM_CONFIGURATION_TABLES: ReadonlySet<string> = new Set([
  "tax_rate",
  "task_type",
  "task_type_role",
  "task_type_duration",
  "task_type_visit",
  "task_type_before_acceptance",
  "task_type_labor",
  "task_type_gate_delivery",
  "item_type",
  "item_type_base_price",
  "item_type_unit_piece",
  "item_type_unit_meter",
  "item_type_unit_square_meter",
  "item_type_withdrawal_excluded",
  "item_type_withdrawal_service",
  "item_type_withdrawal_standard",
  "item_type_material",
  "item_type_material_required",
  "item_type_material_stock_item",
  "task_template",
  "task_template_dependency",
  "job_task_template",
  "job_task_template_after_items",
  "job_task_template_dependency",
  "job_task_template_optional",
  "terms_version",
  "role_link",
  "work_type",
  "work_type_task_type",
  "payment_schedule_step",
  "payment_schedule_step_at_acceptance",
  "payment_schedule_step_before_delivery",
  "payment_schedule_step_on_delivery",
  "payment_schedule_step_gate_start",
  "payment_schedule_step_gate_delivery",
  "configuration_retired",
  "configuration_edited",
  "warehouse",
  "warehouse_address",
  "storage_location",
  "storage_location_label",
  "vehicle",
  "vehicle_retired",
  "address",
  "address_line_2",
]);

/** file-web-library's tables: emptied through `removeFiles` and the uploads' objects, never by a plain delete. */
const FILE_TABLES = new Set([
  "file_branch",
  "file_thing",
  "file",
  "file_png",
  "file_jpeg",
  "file_gif",
  "file_webp",
  "file_avif",
  "file_svg",
  "file_heic",
  "file_pdf",
  "file_original_name",
  "upload",
]);

/** The migration records' tables. */
const MIGRATION_TABLES = new Set(PLATFORM_LIBRARIES.map((library) => library.table));

/**
 * Deletes every row of the schema's tables but the configuration's, the files' and the migration records, in one
 * transaction: the tables' own triggers (audit, facts that never change, type counts) are off while it runs, and a
 * table another one still points at waits for the next pass.
 */
async function deleteData(database: Kysely<PlatformDatabase>): Promise<void> {
  await inTransaction(database, async (transaction) => {
    const { rows } = await sql<{ name: string }>`
      select table_name as name from information_schema.tables
      where table_schema = current_schema() and table_type = 'BASE TABLE' order by table_name`.execute(transaction);
    let pending = rows
      .map((row) => row.name)
      .filter(
        (name) => !PLATFORM_CONFIGURATION_TABLES.has(name) && !FILE_TABLES.has(name) && !MIGRATION_TABLES.has(name),
      );
    const tables = [...pending];
    for (const table of tables) await sql`alter table ${sql.table(table)} disable trigger user`.execute(transaction);
    while (pending.length > 0) {
      const waiting: string[] = [];
      for (const table of pending) if (!(await deleteUnusedRows(transaction, table))) waiting.push(table);
      if (waiting.length === pending.length) throw new Error(`the tables ${waiting.join(", ")} keep each other's rows`);
      pending = waiting;
    }
    for (const table of tables) await sql`alter table ${sql.table(table)} enable trigger user`.execute(transaction);
  });
}

/**
 * Puts the configuration back to the company's, in one transaction: forgets what staff edited and retired in the
 * Configuration area (`configuration_edited`, `configuration_retired`), then writes the configuration again
 * (`writePlatformConfiguration`, the Roles' ids from `role_link`), which deletes every row it doesn't declare (the
 * data that used them is gone) and sets every declared one back to its values.
 */
async function writeCompanyConfiguration(server: PlatformServer): Promise<void> {
  await inTransaction(server.database, async (transaction) => {
    await transaction.deleteFrom("configuration_edited").execute();
    await transaction.deleteFrom("configuration_retired").execute();
    const links = await transaction.selectFrom("role_link").select(["identifier", "role_id"]).execute();
    const roleIds = Object.fromEntries(links.map((link) => [link.identifier, link.role_id]));
    await writePlatformConfiguration(transaction, server.configuration, roleIds);
  });
}

/**
 * Starts the platform's test data again from the seed, for testers on development (the platform's
 * `POST /api/test-data/reset`, after the account system's `resetAccountSystem`): refuses on production (either branch
 * `index`). It deletes every row but the configuration (`PLATFORM_CONFIGURATION_TABLES`) and the migration records,
 * then every file the configuration doesn't keep (`removeFiles`: each object deleted and confirmed gone before its row
 * goes, so a storage that fails leaves the files' rows to try again) and every unfinished upload (its object first),
 * then puts the configuration back to the company's (what staff added, changed or retired in the Configuration area
 * forgotten: `writePlatformConfiguration` again, the running counts starting where the company's stood), then
 * deletes the addresses nothing uses and seeds again (`seedPlatform`).
 *
 * @example
 * const reset = await resetPlatform(server); // { reset: true, files: 12 }
 */
export async function resetPlatform(server: PlatformServer): Promise<PlatformReset> {
  if (server.account.application.branch === "index" || server.files.branch === "index")
    return { reset: false, reason: "branch-protected" };
  const { database } = server;
  await deleteData(database);
  const files = await database
    .selectFrom("file")
    .select("id")
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom("terms_version").select("terms_version.id").whereRef("terms_version.file_id", "=", "file.id"),
        ),
      ),
    )
    .execute();
  const removed = await removeFiles(
    { database, fileStorage: server.files.fileStorage, branch: server.files.branch, area: PLATFORM_FILE_AREA },
    { fileIds: files.map((file) => file.id) },
  );
  if (!removed.removed) return { reset: false, reason: removed.reason };
  const uploads = await database
    .selectFrom("upload")
    .innerJoin("file_branch", "file_branch.id", "upload.file_branch_id")
    .select(["upload.id", "file_branch.identifier as branch"])
    .execute();
  for (const upload of uploads) {
    const key = uploadKey({ branch: upload.branch, area: PLATFORM_FILE_AREA, uploadId: upload.id });
    if (!(await deleteFileObjects(server.files.fileStorage, [key]))) return { reset: false, reason: "file-storage" };
    await database.deleteFrom("upload").where("id", "=", upload.id).execute();
  }
  await writeCompanyConfiguration(server);
  await deleteUnusedAddresses(database);
  await seedPlatform(server);
  return { reset: true, files: removed.count };
}
