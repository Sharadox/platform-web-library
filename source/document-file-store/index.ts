import type { Kysely } from "kysely";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { hashPdf } from "@sharadox/pdf-web-library/pdf-hash";
import { PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import type { DocumentFileInput, StoredDocumentFile } from "@sharadox/platform-web-library/document-file-store/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Keeps a rendered document for good (a quotation's, a payment request's or a terms version's PDF, as sent): its
 * `file` row first, in the caller's transaction, then its object at `<branch>/platform/<thing>/<id>.pdf`, so no
 * object is ever without its row (a rolled-back row leaves an object `sweepOrphanFiles` removes). Answers its id and
 * SHA-256, which proofs record.
 *
 * @example
 * const { fileId, sha256 } = await storeDocumentFile(server, transaction, { thing: "quotation", bytes, name });
 */
export async function storeDocumentFile(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  { thing, bytes, name, contentType = "application/pdf" }: DocumentFileInput,
): Promise<StoredDocumentFile> {
  const { fileId, key } = await insertFile(
    { ...server.files, database, area: PLATFORM_FILE_AREA },
    {
      thing,
      contentType,
      byteSize: bytes.length,
      originalName: name,
      ...(server.now ? { now: server.now().getTime() } : {}),
    },
  );
  await server.files.fileStorage.put(key, bytes, contentType);
  return { fileId, sha256: hashPdf(bytes) };
}
