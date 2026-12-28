import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readFiles } from "@sharadox/file-web-library/file-record";
import { deleteFileObjects } from "@sharadox/file-web-library/file-object-delete";
import { createFileReadAddress } from "@sharadox/file-web-library/file-read-address";
import { completeUpload } from "@sharadox/file-web-library/upload-complete";
import { createUpload } from "@sharadox/file-web-library/upload-create";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { FILE_THING_NAMES, FILE_THINGS, readFileUse } from "@sharadox/platform-web-library/file-thing";
import { PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import { deleteUnusedRows } from "@sharadox/platform-web-library/unused-row-delete";
import type { FileServer } from "@sharadox/file-web-library/file-server/type";
import type { StoredFile } from "@sharadox/file-web-library/file-record/type";
import type { FileThing } from "@sharadox/platform-web-library/file-thing/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

type Database = Kysely<PlatformDatabase>;

/** How long a read address works: a minute, enough to start showing or downloading it. */
export const FILE_READ_SECONDS = 60;

/**
 * The Files section's limits on every upload, at its start and again when its bytes are checked: images up to 25 MiB
 * and 12,000 px a side (one frame of that size at most, decoded), PDFs up to 20 MiB, and at most 50 files per thing.
 *
 * @example
 * PLATFORM_UPLOAD_LIMITS.maximumFilesPerThing; // 50
 */
export const PLATFORM_UPLOAD_LIMITS = {
  maximumBytes: 25 * 1024 * 1024,
  maximumPdfBytes: 20 * 1024 * 1024,
  maximumWidth: 12_000,
  maximumHeight: 12_000,
  maximumPixels: 12_000 * 12_000,
  maximumFilesPerThing: 50,
} as const;

const { maximumFilesPerThing, ...checkLimits } = PLATFORM_UPLOAD_LIMITS;

/** The things that keep their own row (`file_job`…), unlike the documents taken by id. */
const LINKED = FILE_THING_NAMES.filter((thing) => FILE_THINGS[thing].table !== undefined) as [
  FileThing,
  ...FileThing[],
];

const id = z.uuid();
const thing = z.enum(FILE_THING_NAMES as [FileThing, ...FileThing[]]);
const fileOutput = z.object({
  fileId: id,
  contentType: z.string(),
  byteSize: z.number().int(),
  originalName: z.string().nullable(),
  staffOnly: z.boolean(),
  createdAt: z.date(),
});

/** The thing's own table, for checking it is there. */
const THING_TABLES: Record<FileThing, keyof PlatformDatabase> = {
  job: "job",
  item: "item",
  task: "task",
  approval: "approval",
  "supplier-order": "supplier_order",
  party: "party",
  invoice: "invoice",
  "commission-payout": "commission_payout",
};

/**
 * Refuses a thing that needs an id without one (`thing-id-missing`) or whose row isn't there (`thing-missing`); the
 * documents taken by id (an invoice's, a payout's) belong to nothing yet, so they take none.
 */
async function checkThing(database: Database, given: FileThing, thingId: string | undefined): Promise<void> {
  if (FILE_THINGS[given].table === undefined) {
    if (thingId !== undefined) throw new WorkRefusal("thing-id-unexpected", { thing: given });
    return;
  }
  if (thingId === undefined) throw new WorkRefusal("thing-id-missing", { thing: given });
  const row = await database
    .selectFrom(THING_TABLES[given] as "job")
    .select("id")
    .where("id", "=", thingId)
    .executeTakeFirst();
  if (!row) throw new WorkRefusal("thing-missing", { thing: given, thingId });
}

/**
 * Refuses one more file for a thing that has `maximumFilesPerThing` already (`file-limit`). With `lock`, in the
 * transaction that links the file, the thing's row is locked first (`select … for update`), so two uploads completing
 * at once count one after the other and never pass the limit together.
 */
async function checkFileCount(
  database: Database,
  given: FileThing,
  thingId: string | undefined,
  lock = false,
): Promise<void> {
  const { table, column } = FILE_THINGS[given];
  if (table === undefined) return;
  if (lock)
    await database
      .selectFrom(THING_TABLES[given] as "job")
      .select("id")
      .where("id", "=", thingId!)
      .forUpdate()
      .execute();
  const { count } = await database
    .selectFrom(table)
    .select((expression) => expression.fn.countAll<string>().as("count"))
    .where(column! as never, "=", thingId as never)
    .executeTakeFirstOrThrow();
  if (Number(count) >= maximumFilesPerThing)
    throw new WorkRefusal("file-limit", { thing: given, maximum: maximumFilesPerThing });
}

/** A stored file as the operations answer it. */
const answerFile = (file: StoredFile, staffOnly: boolean) => ({
  fileId: file.fileId,
  contentType: file.contentType,
  byteSize: file.byteSize,
  originalName: file.originalName ?? null,
  staffOnly,
  createdAt: file.createdAt,
});

/** The ids of the files of a thing kept for staff. */
async function staffOnlyOf(database: Database, fileIds: readonly string[]): Promise<Set<string>> {
  if (fileIds.length === 0) return new Set();
  const rows = await database.selectFrom("file_staff_only").select("file_id").where("file_id", "in", fileIds).execute();
  return new Set(rows.map((row) => row.file_id));
}

/** A file's use, refusing one that isn't a platform thing's (`file-missing`). */
async function readUseOrRefuse(database: Database, fileId: string) {
  const use = await readFileUse(database, fileId);
  if (use === undefined) throw new WorkRefusal("file-missing", { fileId });
  return use;
}

/**
 * The platform's file operations, through file-web-library on the platform's area (`<branch>/platform/…`): a direct
 * upload (`file-upload-create`, a presigned address the browser sends the bytes to; `file-upload-complete`, the
 * bytes checked for real, recorded and linked to their thing, optionally kept from clients), `file-list` (a thing's
 * files, oldest first), `file-read` (a one-minute address to show or download one), `file-delete` (its object first,
 * confirmed gone, then its row) and `file-visibility-set` (kept from clients, or shown). A file belongs to a job, item,
 * task, approval, supplier order or Party (`file_job`…), or is a document taken by id by another operation (an
 * invoice recorded from elsewhere, `invoice-record`'s `fileId`; a referrer's payout document,
 * `commission-payout-document-set`'s). Each is `{ name, way, description, input, output, run }`, for the registry,
 * which gives each thing's files its own Action.
 *
 * @example
 * const operations = createFileOperations(server);
 * await operations["file-upload-create"].run(database, { thing: "item", thingId, fileName: "sofa.jpg", contentType: "image/jpeg", byteSize });
 */
export function createFileOperations(server: Pick<PlatformServer, "files">) {
  const files = (database: Database): FileServer<PlatformDatabase> => ({
    database,
    ...server.files,
    area: PLATFORM_FILE_AREA,
  });
  return {
    "file-upload-create": {
      name: "file-upload-create",
      way: "write" as const,
      description:
        "Starts uploading a file for a thing (a job, item, task, approval, supplier order or Party, by `thingId`; or an invoice's or payout's document, without one): answers the address to PUT the bytes to, with the headers it must carry, until `expiresAt`. Items and tasks take photos (PNG, JPEG, GIF, WebP, AVIF, HEIC; never SVG); the others PDFs too. Images up to 25 MiB and 12,000 px a side, PDFs up to 20 MiB (`upload-size`), at most 50 files per thing (`file-limit`). A client may upload to their own jobs, their items and approvals. Then call `file-upload-complete`.",
      input: z.object({
        thing,
        thingId: id.optional(),
        fileName: z.string().min(1).max(255),
        contentType: z.string().min(1).max(255),
        byteSize: z.number().int().min(0),
      }),
      output: z.object({
        uploadId: id,
        address: z.object({ url: z.string(), method: z.literal("PUT"), headers: z.record(z.string(), z.string()) }),
        expiresAt: z.date(),
      }),
      run: async (
        database: Database,
        input: { thing: FileThing; thingId?: string; fileName: string; contentType: string; byteSize: number },
      ) => {
        await checkThing(database, input.thing, input.thingId);
        await checkFileCount(database, input.thing, input.thingId);
        const upload = await createUpload(files(database), {
          declaredType: input.contentType,
          fileName: input.fileName,
          byteSize: input.byteSize,
          types: FILE_THINGS[input.thing].types,
          maximumBytes: checkLimits.maximumBytes,
          maximumPdfBytes: checkLimits.maximumPdfBytes,
        });
        if (!upload.created) throw new WorkRefusal(`upload-${upload.reason}`);
        return { uploadId: upload.uploadId, address: upload.address, expiresAt: upload.expiresAt };
      },
    },
    "file-upload-complete": {
      name: "file-upload-complete",
      way: "write" as const,
      description:
        "Completes an upload once its bytes are sent: checks them for real (their type from the content, matching the declared type and the name; their size; an image's dimensions, at most 12,000 px a side; nothing hidden inside; still under 50 files for the thing, `file-limit`), records the file for its thing and answers it; `staffOnly` keeps it from the client (ignored for a client's own upload). Refused bytes are deleted (`upload-<reason>`); `upload-object` means nothing was sent yet.",
      input: z.object({ uploadId: id, thing, thingId: id.optional(), staffOnly: z.boolean().optional() }),
      output: fileOutput,
      run: async (
        database: Database,
        input: { uploadId: string; thing: FileThing; thingId?: string; staffOnly?: boolean },
      ) => {
        await checkThing(database, input.thing, input.thingId);
        await checkFileCount(database, input.thing, input.thingId);
        const { table, column, key, types } = FILE_THINGS[input.thing];
        const staffOnly = input.staffOnly ?? false;
        const done = await completeUpload(files(database), {
          uploadId: input.uploadId,
          thing: key,
          types,
          ...checkLimits,
          link: async (transaction, fileId) => {
            // Counted again under the thing's lock, in the transaction that links it: never 51 at once.
            await checkFileCount(transaction as unknown as Database, input.thing, input.thingId, true);
            if (table !== undefined)
              await transaction
                .insertInto(table)
                .values({ file_id: fileId, [column!]: input.thingId } as never)
                .execute();
            if (staffOnly) await transaction.insertInto("file_staff_only").values({ file_id: fileId }).execute();
          },
        });
        if (!done.completed) throw new WorkRefusal(`upload-${done.reason}`);
        return answerFile(done.file, staffOnly);
      },
    },
    "file-list": {
      name: "file-list",
      way: "read" as const,
      description:
        "Lists a thing's files (a job, item, task, approval, supplier order or Party), oldest first: each file's id, media type, size, original name, whether it is kept from the client, and when it was added. A client sees only the files of their own work not kept from them.",
      input: z.object({ thing: z.enum(LINKED), thingId: id, clientVisible: z.boolean().optional() }),
      output: z.object({ items: z.array(fileOutput) }),
      run: async (database: Database, input: { thing: FileThing; thingId: string; clientVisible?: boolean }) => {
        const { table, column } = FILE_THINGS[input.thing];
        const rows = await database
          .selectFrom(table!)
          .select("file_id")
          .where(column! as never, "=", input.thingId as never)
          .execute();
        const fileIds = rows.map((row) => row.file_id);
        const staffOnly = await staffOnlyOf(database, fileIds);
        const stored = fileIds.length === 0 ? [] : await readFiles(files(database), { fileIds });
        return {
          items: stored
            .filter((file) => !(input.clientVisible && staffOnly.has(file.fileId)))
            .map((file) => answerFile(file, staffOnly.has(file.fileId))),
        };
      },
    },
    "file-read": {
      name: "file-read",
      way: "read" as const,
      description: `Answers an address to show a file (or, with \`download\`, to download it under its original name), working for ${FILE_READ_SECONDS} seconds.`,
      input: z.object({ fileId: id, download: z.boolean().optional() }),
      output: z.object({ address: z.string() }),
      run: async (database: Database, input: { fileId: string; download?: boolean }) => {
        await readUseOrRefuse(database, input.fileId);
        const address = await createFileReadAddress(files(database), {
          fileId: input.fileId,
          expiresInSeconds: FILE_READ_SECONDS,
          download: input.download ?? false,
        });
        return { address: address! };
      },
    },
    "file-delete": {
      name: "file-delete",
      way: "write" as const,
      description:
        "Deletes a file: its row (refused as `file-kept` while a document holds it, an invoice or payout), then its object, confirmed gone (`file-storage` when it stays, keeping the row).",
      input: z.object({ fileId: id }),
      output: z.null(),
      run: (database: Database, { fileId }: { fileId: string }) =>
        inTransaction(database, async (transaction) => {
          await readUseOrRefuse(transaction, fileId);
          const [file] = await readFiles(files(transaction), { fileIds: [fileId] });
          if (!(await deleteUnusedRows(transaction, "file", { id: fileId })))
            throw new WorkRefusal("file-kept", { fileId });
          if (!(await deleteFileObjects(server.files.fileStorage, [file!.key])))
            throw new WorkRefusal("file-storage", { fileId });
          return null;
        }),
    },
    "file-visibility-set": {
      name: "file-visibility-set",
      way: "write" as const,
      description: "Keeps a file from the client (`staffOnly: true`) or shows it to them (`false`).",
      input: z.object({ fileId: id, staffOnly: z.boolean() }),
      output: z.null(),
      run: async (database: Database, { fileId, staffOnly }: { fileId: string; staffOnly: boolean }) => {
        await readUseOrRefuse(database, fileId);
        if (staffOnly)
          await database
            .insertInto("file_staff_only")
            .values({ file_id: fileId })
            .onConflict((conflict) => conflict.column("file_id").doNothing())
            .execute();
        else await database.deleteFrom("file_staff_only").where("file_id", "=", fileId).execute();
        return null;
      },
    },
  };
}
