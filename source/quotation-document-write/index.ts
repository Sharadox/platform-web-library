import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { formatMoney } from "@sharadox/money-web-library/money-format";
import { negateMoney } from "@sharadox/money-web-library/money-negate";
import { planPaymentSchedule } from "@sharadox/payment-web-library/payment-schedule-plan";
import type { QuotationUnit } from "@sharadox/work-web-library/quotation-read/type";
import { writeDocumentClient } from "@sharadox/platform-web-library/document-client-write";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { writeDocumentDate } from "@sharadox/platform-web-library/document-date-write";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { writeDocumentPercent } from "@sharadox/platform-web-library/document-percent-write";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import type { DocumentTableRow } from "@sharadox/platform-web-library/document-table/type";
import type { QuotationDocumentProperties } from "@sharadox/platform-web-library/quotation-document/type";
import type { QuotationDocumentInput } from "@sharadox/platform-web-library/quotation-document-write/type";

/** Each unit's symbol after a quantity (pieces have none). */
const UNIT_SYMBOLS: Readonly<Record<QuotationUnit, string>> = { piece: "", meter: " m", "square-meter": " m²" };

/**
 * Everything a quotation's PDF prints (`QuotationDocument`), written in the client's language from the quotation as
 * frozen: the company block and legal footer, "Orçamento 2027/1" (`writeDocumentNumber`, in the configuration's numbering style), the client block (its main email, its billing
 * address or else its first, the date it was sent or else made, its validity, phone and tax number), a row per line
 * (quantity with its unit, unit price, amount) with notes for its type and materials and its own discounts, the
 * quotation's discounts and totals with tax per rate, the payment schedule's shares with their amounts and where
 * transfers go, the address to view and accept it online, and the terms with their version and SHA-256.
 *
 * @example
 * const bytes = await renderPdf(<QuotationDocument {...writeQuotationDocument(input)} />);
 */
export function writeQuotationDocument(input: QuotationDocumentInput): QuotationDocumentProperties {
  const { quotation, client, configuration, locale, siteAddress, steps, itemTypes, materials, terms } = input;
  const words = readDocumentWords(locale);
  const { company, documents } = configuration;
  const country = company.address.countryCode;
  const money = (amount: Parameters<typeof formatMoney>[0]) => formatMoney(amount, words.locale);
  const typeWords = configuration.words[locale] ?? {};
  const rows = quotation.lines.flatMap((line): DocumentTableRow[] => {
    const type = typeWords[`platform.item_type.${itemTypes.get(line.itemId)}`];
    const note = [type, ...(materials.get(line.itemId) ?? [])].filter(Boolean).join(" · ");
    const quantity = new Intl.NumberFormat(words.locale, { maximumFractionDigits: 3 }).format(Number(line.quantity));
    return [
      {
        values: {
          item: line.description,
          quantity: `${quantity}${UNIT_SYMBOLS[line.unit]}`,
          price: money(line.unitAmount),
          total: money(line.amount),
        },
      },
      ...(note ? [{ values: { item: note }, note: true }] : []),
      ...line.discounts.map((discount) => ({
        values: { item: `${words.discount} · ${discount.description}`, total: money(negateMoney(discount.amount)) },
        note: true,
      })),
    ];
  });
  const shares = quotation.total.amount > 0 ? planPaymentSchedule(quotation.total, steps) : [];
  return {
    language: words.locale,
    title: writeDocumentNumber("quotation", quotation.number, locale, configuration.quotation.numbering.style),
    look: readDocumentLook(documents.branding),
    company: writeDocumentCompany(configuration, words),
    client: writeDocumentClient(client, words, country, [
      {
        label: words.date,
        value: writeDocumentDate(quotation.facts.sentAt ?? quotation.createdAt, words.locale, company.timeZone),
      },
      { label: words.validUntil, value: writeDocumentDate(quotation.validUntil, words.locale) },
    ]),
    columns: [
      { key: "item", label: words.item, width: 5 },
      { key: "quantity", label: words.quantity, width: 1.4, align: "end" },
      { key: "price", label: words.price, width: 1.4, align: "end" },
      { key: "total", label: words.total, width: 1.4, align: "end" },
    ],
    rows,
    totals: [
      ...quotation.discounts.map((discount) => ({
        label: discount.description,
        value: money(negateMoney(discount.amount)),
      })),
      { label: words.netTotal, value: money(quotation.net) },
      ...quotation.taxes.map((rate) => ({
        label: words.tax(writeDocumentPercent(rate.basisPoints, words.locale)),
        value: money(rate.tax),
      })),
      { label: words.totalWithTax, value: money(quotation.total), emphasis: true },
    ],
    payment: {
      title: words.payment,
      lines: [
        ...shares.map(
          (share) =>
            `${writeDocumentPercent(share.basisPoints, words.locale)} · ${words.moment[share.when]} · ${money(share.amount)}`,
        ),
        ...(documents.iban && shares.length > 0
          ? [words.transfer(documents.iban), ...(documents.bank ? [`${words.bank} · ${documents.bank}`] : [])]
          : []),
      ],
    },
    online: { text: words.onlineQuotation, address: `${siteAddress}/${locale}/quotation/${quotation.id}` },
    terms: {
      title: words.terms,
      sentences: terms.sentences,
      version: terms.sha256 ? words.termsVersion(terms.version, terms.sha256) : words.version(terms.version),
    },
    pageLabel: words.page,
  };
}
