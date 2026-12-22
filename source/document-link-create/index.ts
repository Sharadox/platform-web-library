import { createHash, randomBytes } from "node:crypto";
import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { DocumentLinkCreate } from "@sharadox/platform-web-library/document-link-create/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** The SHA-256 of a link's token, as `document_link.token_hash` keeps it. */
export function hashDocumentLinkToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Makes a link an email carries (`?link=<token>`) that opens one thing without signing in until `expiresAt`: a new
 * random token (32 bytes, base64url), of which only the SHA-256 is kept. Answers the token, shown only this once.
 *
 * @example
 * const token = await createDocumentLink(transaction, { type: "quotation", subjectId: quotationId, expiresAt });
 */
export function createDocumentLink(
  database: Kysely<PlatformDatabase>,
  { type, subjectId, expiresAt }: DocumentLinkCreate,
): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  return inTransaction(database, async (transaction) => {
    const { id } = await transaction
      .insertInto("document_link")
      .values({ token_hash: hashDocumentLinkToken(token), expires_at: expiresAt })
      .returning("id")
      .executeTakeFirstOrThrow();
    if (type === "quotation")
      await transaction
        .insertInto("document_link_quotation")
        .values({ document_link_id: id, quotation_id: subjectId })
        .execute();
    else if (type === "payment-request")
      await transaction
        .insertInto("document_link_payment_request")
        .values({ document_link_id: id, payment_request_id: subjectId })
        .execute();
    else if (type === "approval")
      await transaction
        .insertInto("document_link_approval")
        .values({ document_link_id: id, approval_id: subjectId })
        .execute();
    else
      await transaction
        .insertInto("document_link_appointment")
        .values({ document_link_id: id, appointment_id: subjectId })
        .execute();
    return token;
  });
}
