import type { Kysely } from "kysely";
import { readFiles } from "@sharadox/file-web-library/file-record";
import { PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * A kept document's bytes, as stored (to attach it to an email again: the client's copy is the one sent), or null
 * when there is no such file or object.
 *
 * @example
 * const pdf = await readDocumentFile(server, quotation.file.fileId);
 */
export async function readDocumentFile(
  server: PlatformServer,
  fileId: string,
  database: Kysely<PlatformDatabase> = server.database,
): Promise<Uint8Array | null> {
  const [file] = await readFiles({ ...server.files, database, area: PLATFORM_FILE_AREA }, { fileIds: [fileId] });
  if (!file) return null;
  return (await server.files.fileStorage.get(file.key))?.bytes ?? null;
}
