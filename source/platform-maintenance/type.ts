/** What one daily maintenance run deleted. */
export interface PlatformMaintenance {
  /** Addresses nothing points at any more (party-web-library's `deleteUnusedAddresses`). */
  addresses: number;
  /** Payment provider events handled more than 90 days ago (`sweepProviderEvents`). */
  providerEvents: number;
  /** Uploads never completed, a day old or more, their objects first (`sweepUploads`). */
  uploads: number;
  /** Objects of the platform's area that no file or upload knows, a day old or more (`sweepOrphanFiles`). */
  orphanFiles: number;
  /** Email links past their expiry (`document_link`, with their type rows). */
  documentLinks: number;
}
