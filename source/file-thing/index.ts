import type { Kysely } from "kysely";
import { IMAGE_FILE_TYPES } from "@sharadox/file-web-library/file-type";
import type { FileTypeIdentifier } from "@sharadox/file-web-library/file-type/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { FileThing, FileThingDefinition, FileUse } from "@sharadox/platform-web-library/file-thing/type";

/** The pictures a browser shows and iPhones' HEIC, never SVG (the Files section: SVG is refused for every thing). */
const PICTURES: readonly FileTypeIdentifier[] = [...IMAGE_FILE_TYPES.filter((type) => type !== "svg"), "heic"];
const DOCUMENTS: readonly FileTypeIdentifier[] = [...PICTURES, "pdf"];

/**
 * What a platform file may belong to, each with its link table (none for the documents another operation takes by
 * id: an invoice recorded from elsewhere, a referrer's payout document), the thing its objects are kept under
 * (`<branch>/platform/<key>/…`) and the types it may be: photos (pictures, HEIC included) for items and tasks,
 * documents (pictures and PDFs) for the rest. SVG is never one of them.
 *
 * @example
 * FILE_THINGS.item; // { table: "file_item", column: "item_id", key: "item-photo", types: [...] }
 */
export const FILE_THINGS: Readonly<Record<FileThing, FileThingDefinition>> = {
  job: { table: "file_job", column: "job_id", key: "job-file", types: DOCUMENTS },
  item: { table: "file_item", column: "item_id", key: "item-photo", types: PICTURES },
  task: { table: "file_task", column: "task_id", key: "task-photo", types: PICTURES },
  approval: { table: "file_approval", column: "approval_id", key: "approval-file", types: DOCUMENTS },
  "supplier-order": {
    table: "file_supplier_order",
    column: "supplier_order_id",
    key: "supplier-order-file",
    types: DOCUMENTS,
  },
  party: { table: "file_party", column: "party_id", key: "party-file", types: DOCUMENTS },
  invoice: { key: "invoice-document", types: DOCUMENTS },
  "commission-payout": { key: "payout-document", types: DOCUMENTS },
};

/** Every thing a file may belong to. */
export const FILE_THING_NAMES = Object.keys(FILE_THINGS) as FileThing[];

/**
 * What a file belongs to: the thing and its id through the link tables, or the document kind it was uploaded as (an
 * invoice's or payout's, by its objects' key; `thingId` null); undefined for a file of no platform thing (a
 * quotation's PDF, a terms version) or none at all.
 *
 * @example
 * const use = await readFileUse(database, fileId); // { thing: "item", thingId: "0195…", staffOnly: false }
 */
export async function readFileUse(database: Kysely<PlatformDatabase>, fileId: string): Promise<FileUse | undefined> {
  const staffOnly =
    (await database.selectFrom("file_staff_only").select("id").where("file_id", "=", fileId).executeTakeFirst()) !==
    undefined;
  for (const thing of FILE_THING_NAMES) {
    const { table, column } = FILE_THINGS[thing];
    if (table === undefined) continue;
    const row = (await database
      .selectFrom(table)
      .select(`${column!} as id` as never)
      .where("file_id", "=", fileId)
      .executeTakeFirst()) as { id: string } | undefined;
    if (row) return { thing, thingId: row.id, staffOnly };
  }
  const kept = await database
    .selectFrom("file")
    .innerJoin("file_thing", "file_thing.id", "file.file_thing_id")
    .select("file_thing.identifier")
    .where("file.id", "=", fileId)
    .executeTakeFirst();
  const document = FILE_THING_NAMES.find(
    (thing) => FILE_THINGS[thing].table === undefined && FILE_THINGS[thing].key === kept?.identifier,
  );
  return document === undefined ? undefined : { thing: document, thingId: null, staffOnly };
}
