import { createHash } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createDocumentLink } from "@sharadox/platform-web-library/document-link-create";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("keeps only the token's SHA-256, with the thing it opens and its end", async () => {
  const { database } = platform.server;
  const { quotationId } = await createTestAcceptedJob(platform, [
    { itemType: "curtain", quantity: 1, unitAmount: 100 },
  ]);
  const expiresAt = new Date("2027-02-19T10:00:00Z");
  const token = await createDocumentLink(database, { type: "quotation", subjectId: quotationId, expiresAt });
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  const row = await database
    .selectFrom("document_link")
    .innerJoin("document_link_quotation", "document_link_quotation.document_link_id", "document_link.id")
    .select(["token_hash", "expires_at", "quotation_id"])
    .executeTakeFirstOrThrow();
  expect(row).toEqual({
    token_hash: createHash("sha256").update(token).digest("hex"),
    expires_at: expiresAt,
    quotation_id: quotationId,
  });
  expect(await createDocumentLink(database, { type: "quotation", subjectId: quotationId, expiresAt })).not.toBe(token);
});
