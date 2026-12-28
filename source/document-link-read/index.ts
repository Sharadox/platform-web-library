import type { Kysely } from "kysely";
import { hashDocumentLinkToken } from "@sharadox/platform-web-library/document-link-create";
import type { DocumentLink } from "@sharadox/platform-web-library/document-link-read/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * What a link's token (`?link=`) opens while it hasn't expired (`now` before `expires_at`); null for an unknown or
 * expired token. A page then shows that one thing, read-only, plus paying and picking slots.
 *
 * @example
 * const link = await readDocumentLink(database, token); // { type: "payment-request", subjectId, expiresAt }
 */
export async function readDocumentLink(
  database: Kysely<PlatformDatabase>,
  token: string,
  now: Date = new Date(),
): Promise<DocumentLink | null> {
  const row = await database
    .selectFrom("document_link")
    .leftJoin("document_link_quotation", "document_link_quotation.document_link_id", "document_link.id")
    .leftJoin("document_link_payment_request", "document_link_payment_request.document_link_id", "document_link.id")
    .leftJoin("document_link_approval", "document_link_approval.document_link_id", "document_link.id")
    .leftJoin("document_link_appointment", "document_link_appointment.document_link_id", "document_link.id")
    .select([
      "document_link.expires_at",
      "document_link_quotation.quotation_id",
      "document_link_payment_request.payment_request_id",
      "document_link_approval.approval_id",
      "document_link_appointment.appointment_id",
    ])
    .where("document_link.token_hash", "=", hashDocumentLinkToken(token))
    .where("document_link.expires_at", ">", now)
    .executeTakeFirst();
  if (!row) return null;
  const expiresAt = row.expires_at;
  if (row.quotation_id) return { type: "quotation", subjectId: row.quotation_id, expiresAt };
  if (row.payment_request_id) return { type: "payment-request", subjectId: row.payment_request_id, expiresAt };
  if (row.approval_id) return { type: "approval", subjectId: row.approval_id, expiresAt };
  return { type: "appointment", subjectId: row.appointment_id!, expiresAt };
}
