import type { Kysely } from "kysely";
import type { EmailRow } from "@sharadox/email-web-library/email-layout/type";
import type { EmailAttachment } from "@sharadox/email-web-library/email-message/type";
import type { DocumentLinkType } from "@sharadox/platform-web-library/document-link-create/type";
import type { EmailValues, PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** Where an email's action row leads: a platform page (`quotation/<id>`, under `/<locale>/`), with the thing a `?link=` opens there, or an address of its own. */
export type ClientEmailPage =
  { path: string; link?: { type: DocumentLinkType; subjectId: string } } | { address: string };

/** One email to a client or a referrer (a Party), as its reader writes it. */
export interface ClientEmail {
  identifier: PlatformEmailIdentifier;
  partyId: string;
  /** The language it is written in (`readPartyLanguage`). */
  locale: string;
  values: Omit<EmailValues, "company">;
  rows?: readonly EmailRow[];
  page?: ClientEmailPage;
  attachments?: readonly EmailAttachment[];
  /** Whether the person may turn it off (reminders, the review request). */
  optional?: boolean;
}

/** Reads what one message's email says, or null when there is nothing to send (no such thing, no one to send it to). */
export type ClientEmailRead = (
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  message: PlatformMessage,
) => Promise<ClientEmail | null>;
