import { writeDocumentFileName } from "@sharadox/platform-web-library/document-number-write";
import type { Kysely } from "kysely";
import { readParty } from "@sharadox/party-web-library/party-read";
import { readPaymentRequest } from "@sharadox/payment-web-library/payment-request-read";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { PaymentRequestDocument } from "@sharadox/platform-web-library/payment-request-document";
import { writePaymentRequestDocument } from "@sharadox/platform-web-library/payment-request-document-write";
import { readPaymentScheduleSteps } from "@sharadox/platform-web-library/payment-schedule-step-read";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { RenderedDocument } from "@sharadox/platform-web-library/rendered-document/type";

/**
 * A payment request's PDF as it is now (`PaymentRequestDocument`), in its payer's language: the job it is for
 * (`job_payment_request`), its share and the moment its schedule step asks it, what is paid and owed, where transfers
 * go and the address to pay online. Rendered when it is sent, and kept. Null when there is no such request.
 *
 * @example
 * const { bytes, name } = (await renderPaymentRequestPdf(server, paymentRequestId, transaction))!;
 */
export async function renderPaymentRequestPdf(
  server: PlatformServer,
  paymentRequestId: string,
  database: Kysely<PlatformDatabase> = server.database,
): Promise<RenderedDocument | null> {
  const { configuration } = server;
  const options = createPlatformOptions({ ...server, database });
  const request = await readPaymentRequest(database, { paymentRequestId }, options.payment);
  if (!request) return null;
  const payer = (await readParty(database, request.payerPartyId))!;
  const locale = await readPartyLanguage(server, payer.id, database);
  const job = await database
    .selectFrom("job_payment_request")
    .innerJoin("job", "job.id", "job_payment_request.job_id")
    .select(["job.number", "job.title"])
    .where("job_payment_request.payment_request_id", "=", paymentRequestId)
    .executeTakeFirst();
  const steps = request.scheduleStepId ? await readPaymentScheduleSteps(database, configuration) : [];
  const step = steps.find((one) => one.stepId === request.scheduleStepId);
  const properties = writePaymentRequestDocument({
    request,
    payer,
    job: job ?? null,
    moment: step?.when ?? null,
    configuration,
    locale,
    siteAddress: server.siteAddress,
  });
  return {
    bytes: await renderPdf(<PaymentRequestDocument {...properties} />),
    locale,
    name: writeDocumentFileName("payment-request", request.number, locale, configuration.quotation.numbering.style),
  };
}
