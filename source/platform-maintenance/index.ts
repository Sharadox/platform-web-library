import { deleteUnusedAddresses } from "@sharadox/party-web-library/address-unused-delete";
import { sweepProviderEvents } from "@sharadox/payment-web-library/provider-event-sweep";
import { sweepOrphanFiles } from "@sharadox/file-web-library/file-sweep";
import { sweepUploads } from "@sharadox/file-web-library/upload-sweep";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { PlatformMaintenance } from "@sharadox/platform-web-library/platform-maintenance/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's daily maintenance (the site's `/api/maintenance`, daily at 04:17 UTC, after the account system's):
 * deletes the addresses nothing uses, the payment provider events past their replay window, the uploads never
 * completed and the objects no file knows (each object first, confirmed gone, in the platform's area of the server's
 * branch), and the email links past their expiry. Each step is its own library's; the run answers what each deleted.
 *
 * @example
 * const deleted = await runPlatformMaintenance(server); // { addresses: 2, providerEvents: 0, uploads: 1, … }
 */
export async function runPlatformMaintenance(server: PlatformServer): Promise<PlatformMaintenance> {
  const now = server.now?.() ?? new Date();
  const { database } = server;
  const files = createPlatformOptions(server).file;
  const addresses = await deleteUnusedAddresses(database);
  const providerEvents = await sweepProviderEvents(database, { now });
  const uploads = await sweepUploads(files, { now: now.getTime() });
  const orphanFiles = await sweepOrphanFiles(files, { now: now.getTime() });
  const expired = await database.deleteFrom("document_link").where("expires_at", "<=", now).executeTakeFirst();
  return { addresses, providerEvents, uploads, orphanFiles, documentLinks: Number(expired.numDeletedRows) };
}
