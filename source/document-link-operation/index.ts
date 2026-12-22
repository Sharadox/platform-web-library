import type { Kysely } from "kysely";
import { z } from "zod";
import { createPaymentOperations } from "@sharadox/payment-web-library/payment-operation";
import { createScheduleOperations } from "@sharadox/schedule-web-library/schedule-operation";
import { createOperationContext } from "@sharadox/work-web-library/operation-context";
import { createWorkOperations } from "@sharadox/work-web-library/work-operation-create";
import { readDocumentLink } from "@sharadox/platform-web-library/document-link-read";
import { DocumentLinkRefusal } from "@sharadox/platform-web-library/document-link-refusal";
import type { DocumentLink } from "@sharadox/platform-web-library/document-link-read/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

type Database = Kysely<PlatformDatabase>;
type Run = (database: Database, input: object, context: unknown) => Promise<unknown>;

/** A link's token as an email carries it (`?link=`): 32 random bytes in base64url, with room to spare. */
const link = z.string().min(1).max(200);

/**
 * The platform's operations opened by an email's link (`?link=<token>`, P3's `document_link`) instead of an Access:
 * `document-link-read` (the one quotation, payment request, approval or appointment the token opens while it hasn't
 * expired, read-only) and `document-link-checkout-create` (a checkout to pay the payment request it opens, returning
 * only to the platform's own site). Each is marked `link: true`: the registry gives it no access alternatives and the
 * API serves it without an Access (still rate limited per address); the token, looked up by its SHA-256, is its only
 * authority, and it reaches nothing but the thing the token names. Refusals: `link-missing`,
 * `return-address-invalid`.
 *
 * @example
 * const operations = createDocumentLinkOperations(options, server);
 * const { type, document } = await operations["document-link-read"].run(database, { link: token });
 */
export function createDocumentLinkOperations(
  options: PlatformOptions,
  server: Pick<PlatformServer, "siteAddress" | "now">,
) {
  const work = createWorkOperations(options.workOperations);
  const payment = createPaymentOperations(options.payment);
  const schedule = createScheduleOperations(options.schedule);
  const readers = {
    quotation: { operation: work["quotation-read"], field: "quotationId" },
    "payment-request": { operation: payment["payment-request-read"], field: "paymentRequestId" },
    approval: { operation: work["approval-read"], field: "approvalId" },
    appointment: { operation: schedule["appointment-read"], field: "appointmentId" },
  } as const;
  const open = async (database: Database, token: string): Promise<DocumentLink> => {
    const found = await readDocumentLink(database, token, server.now?.() ?? new Date());
    if (!found) throw new DocumentLinkRefusal("link-missing");
    return found;
  };
  const variant = <Type extends keyof typeof readers>(type: Type) =>
    z.object({
      type: z.literal(type),
      subjectId: z.uuid(),
      expiresAt: z.date(),
      document: readers[type].operation.output as z.ZodType,
    });
  const origin = new URL(server.siteAddress).origin;
  const checkout = payment["payment-request-checkout-create"];
  return {
    "document-link-read": {
      name: "document-link-read",
      way: "read" as const,
      link: true as const,
      description:
        "Reads the one thing an email's link opens (`link`, the token after `?link=`), without signing in, while the link hasn't expired (60 days): a quotation, payment request, approval or appointment, as its own read answers it, with the link's expiry. Refused `link-missing` for an unknown or expired token.",
      input: z.object({ link }),
      output: z.discriminatedUnion("type", [
        variant("quotation"),
        variant("payment-request"),
        variant("approval"),
        variant("appointment"),
      ]),
      run: async (database: Database, input: { link: string }) => {
        const found = await open(database, input.link);
        const reader = readers[found.type];
        const document = await (reader.operation.run as unknown as Run)(
          database,
          { [reader.field]: found.subjectId },
          createOperationContext(),
        );
        return { ...found, document };
      },
    },
    "document-link-checkout-create": {
      name: "document-link-checkout-create",
      way: "write" as const,
      link: true as const,
      description:
        "Starts paying the payment request an email's link opens (`link`), without signing in: a checkout at the payment provider for what it owes now, in the methods offered (or only `method`), returning to `successUrl` or `cancelUrl`, which must be the platform's own addresses. Refused `link-missing` when the token is unknown, expired or opens something else, `return-address-invalid` for another site.",
      input: (checkout.input as unknown as z.ZodObject).omit({ paymentRequestId: true }).extend({ link }),
      output: checkout.output,
      run: async (
        database: Database,
        { link: token, ...input }: { link: string; successUrl: string; cancelUrl: string },
      ) => {
        const found = await open(database, token);
        if (found.type !== "payment-request") throw new DocumentLinkRefusal("link-missing");
        if ([input.successUrl, input.cancelUrl].some((address) => new URL(address).origin !== origin))
          throw new DocumentLinkRefusal("return-address-invalid");
        return (checkout.run as unknown as Run)(database, { ...input, paymentRequestId: found.subjectId }, null);
      },
    },
  };
}
