import { writeDocumentFileName } from "@sharadox/platform-web-library/document-number-write";
import type { Kysely } from "kysely";
import { readParty } from "@sharadox/party-web-library/party-read";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readQuotation } from "@sharadox/work-web-library/quotation-read";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { readPaymentScheduleSteps } from "@sharadox/platform-web-library/payment-schedule-step-read";
import { QuotationDocument } from "@sharadox/platform-web-library/quotation-document";
import { writeQuotationDocument } from "@sharadox/platform-web-library/quotation-document-write";
import { readTermsSentences } from "@sharadox/platform-web-library/terms-sentences-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { RenderedDocument } from "@sharadox/platform-web-library/rendered-document/type";

/**
 * A quotation's PDF as it is now (`QuotationDocument`), in the language of the terms it carries (else its client's):
 * its lines with their item types' words (`platform.item_type.<identifier>`) and their tasks' materials, the payment
 * schedule, the address to accept it online and the terms' sentences from the configuration (current or
 * `previousTerms`) with their SHA-256. Rendered once, when it is sent, and kept: the client's copy and the proof
 * match. Null when there is no such quotation; throws when the configuration lacks its terms.
 *
 * @example
 * const { bytes, name } = (await renderQuotationPdf(server, quotationId, transaction))!;
 */
export async function renderQuotationPdf(
  server: PlatformServer,
  quotationId: string,
  database: Kysely<PlatformDatabase> = server.database,
): Promise<RenderedDocument | null> {
  const { configuration } = server;
  const quotation = await readQuotation(database, quotationId, { currency: configuration.company.currency });
  if (!quotation) return null;
  const client = (await readParty(database, quotation.clientPartyId))!;
  const locale = quotation.terms?.localeIdentifier ?? (await readPartyLanguage(server, client.id, database));
  const version = quotation.terms?.identifier ?? configuration.documents.terms.version;
  const sentences = readTermsSentences(configuration.documents, version, locale);
  if (!sentences) throw new Error(`The terms "${version}" in "${locale}" are not in the configuration`);
  const itemIds = quotation.lines.map((line) => line.itemId);
  const types = await database
    .selectFrom("item")
    .innerJoin("item_type", "item_type.id", "item.item_type_id")
    .select(["item.id", "item_type.identifier"])
    .where("item.id", "in", itemIds)
    .execute();
  const materials = await database
    .selectFrom("task_material")
    .innerJoin("task_item", "task_item.task_id", "task_material.task_id")
    .innerJoin("stock_item", "stock_item.id", "task_material.stock_item_id")
    .select(["task_item.item_id", "stock_item.name"])
    .where("task_item.item_id", "in", itemIds)
    .orderBy("stock_item.name")
    .execute();
  const materialsByItem = new Map<string, string[]>();
  for (const { item_id, name } of materials)
    materialsByItem.set(item_id, [...new Set([...(materialsByItem.get(item_id) ?? []), name])]);
  const properties = writeQuotationDocument({
    quotation,
    client,
    configuration,
    locale,
    siteAddress: server.siteAddress,
    steps: await readPaymentScheduleSteps(database, configuration),
    itemTypes: new Map(types.map((type) => [type.id, type.identifier])),
    materials: materialsByItem,
    terms: { sentences, version, ...(quotation.terms ? { sha256: quotation.terms.sha256 } : {}) },
  });
  return {
    bytes: await renderPdf(<QuotationDocument {...properties} />),
    locale,
    name: writeDocumentFileName("quotation", quotation.number, locale, configuration.quotation.numbering.style),
  };
}
