import type { Kysely } from "kysely";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformHooks, PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** What the flow is given besides the server: where its messages go, the optional tasks, the Roles' ids. */
export interface PlatformFlowInput {
  /** Where the flow's messages go (P3's emails and Communications); nowhere unless told. */
  send?: PlatformMessageSend;
  /** The keys of the optional job tasks to make when a job's quotation is accepted (`installation`); none unless told. */
  readOptionalTaskKeys?: (transaction: Kysely<PlatformDatabase>, jobId: string) => Promise<readonly string[]>;
  /** Each platform Role identifier's id in the account system, for the work's configuration operations. */
  roleIds?: Readonly<Record<string, string>>;
}

/**
 * What the flow's steps work with: the server, every library's options with the flow's own hooks plugged in (so a
 * step's change tells the flow in turn), and where messages go.
 */
export interface PlatformFlow {
  server: PlatformServer;
  options: PlatformOptions;
  hooks: PlatformHooks;
  send: PlatformMessageSend;
  readOptionalTaskKeys: (transaction: Kysely<PlatformDatabase>, jobId: string) => Promise<readonly string[]>;
}
