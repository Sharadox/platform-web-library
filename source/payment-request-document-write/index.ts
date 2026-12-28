import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { formatMoney } from "@sharadox/money-web-library/money-format";
import { writeDocumentClient } from "@sharadox/platform-web-library/document-client-write";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { writeDocumentDate } from "@sharadox/platform-web-library/document-date-write";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { writeDocumentPercent } from "@sharadox/platform-web-library/document-percent-write";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import type { PaymentRequestDocumentProperties } from "@sharadox/platform-web-library/payment-request-document/type";
import type { PaymentRequestDocumentInput } from "@sharadox/platform-web-library/payment-request-document-write/type";

/**
 * Everything a payment request's PDF prints (`PaymentRequestDocument`), in the payer's language: the company block
 * and legal footer, "Pedido de Pagamento 2027/1" (`writeDocumentNumber`), the payer block with the date it was sent (else made) and its due
 * date, what it is for (the job, its share and when the schedule asks it), the amount, what is already paid and what
 * is owed, where transfers go with the reference to give, and the address to pay online.
 *
 * @example
 * const bytes = await renderPdf(<PaymentRequestDocument {...writePaymentRequestDocument(input)} />);
 */
export function writePaymentRequestDocument(input: PaymentRequestDocumentInput): PaymentRequestDocumentProperties {
  const { request, payer, job, moment, configuration, locale, siteAddress } = input;
  const words = readDocumentWords(locale);
  const { company, documents } = configuration;
  const money = (amount: Parameters<typeof formatMoney>[0]) => formatMoney(amount, words.locale);
  const purpose = [
    job
      ? `${words.job} ${job.number} · ${job.title}`
      : writeDocumentNumber("payment-request", request.number, locale, configuration.quotation.numbering.style),
    request.kind.type === "percentage" ? writeDocumentPercent(request.kind.basisPoints, words.locale) : undefined,
    moment ? words.moment[moment] : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    language: words.locale,
    title: writeDocumentNumber("payment-request", request.number, locale, configuration.quotation.numbering.style),
    look: readDocumentLook(documents.branding),
    company: writeDocumentCompany(configuration, words),
    client: writeDocumentClient(payer, words, company.address.countryCode, [
      {
        label: words.date,
        value: writeDocumentDate(request.sentAt ?? request.createdAt, words.locale, company.timeZone),
      },
      { label: words.dueDate, value: writeDocumentDate(request.dueDate, words.locale) },
    ]),
    columns: [
      { key: "item", label: words.item, width: 5 },
      { key: "amount", label: words.amount, width: 1.4, align: "end" },
    ],
    rows: [{ values: { item: purpose, amount: money(request.amount) } }],
    totals: [
      { label: words.amount, value: money(request.amount) },
      ...(request.paid.amount > 0 ? [{ label: words.paid, value: money(request.paid) }] : []),
      { label: words.owed, value: money(request.owed), emphasis: true },
    ],
    payment: {
      title: words.payment,
      lines: [
        ...(documents.iban ? [words.transfer(documents.iban)] : []),
        ...(documents.bank ? [`${words.bank} · ${documents.bank}`] : []),
        `${words.reference} · ${request.number}`,
      ],
    },
    online: { text: words.onlinePayment, address: `${siteAddress}/${locale}/payment-request/${request.id}` },
    pageLabel: words.page,
  };
}
