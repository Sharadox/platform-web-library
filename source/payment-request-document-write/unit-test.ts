import { expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { writePaymentRequestDocument } from "@sharadox/platform-web-library/payment-request-document-write";
import { TEST_CLIENT, TEST_PAYMENT_REQUEST } from "@sharadox/platform-web-library/test-document-fixture";

const space = (text: string) => text.replaceAll("\u00a0", " ");
const input = {
  request: TEST_PAYMENT_REQUEST,
  payer: TEST_CLIENT,
  job: { number: "EX-2026-0001", title: "Living Room" },
  moment: "acceptance" as const,
  configuration: EXAMPLE_PLATFORM_CONFIGURATION,
  locale: "pt",
  siteAddress: "https://platform.example.com",
};

test("writes a payment request: what it is for, what is paid and owed, by when, and how to pay", () => {
  const document = writePaymentRequestDocument(input);
  expect(document.title).toBe("Pedido de Pagamento · 2026-0007");
  expect(document.language).toBe("pt-PT");
  expect(document.client.right).toEqual([
    { label: "Data", value: "21/12/2026" },
    { label: "Data Limite", value: "28/12/2026" },
    { label: "Telefone", value: "+351 912 345 678" },
    { label: "NIF", value: "123456789" },
  ]);
  expect(
    document.rows.map((row) => ({ ...row, values: { ...row.values, amount: space(row.values.amount!) } })),
  ).toEqual([{ values: { item: "Trabalho EX-2026-0001 · Living Room · 50% · Na Aceitação", amount: "451,25 €" } }]);
  expect(document.totals.map((row) => ({ ...row, value: space(row.value) }))).toEqual([
    { label: "Valor", value: "451,25 €" },
    { label: "Já Pago", value: "100,00 €" },
    { label: "A Pagar", value: "351,25 €", emphasis: true },
  ]);
  expect(document.payment).toEqual({
    title: "Pagamento",
    lines: [
      "Transferências bancárias para o IBAN PT50 0002 0123 1234 5678 9015 4.",
      "Banco · Example Bank",
      "Referência · 2026-0007",
    ],
  });
  expect(document.online).toEqual({
    text: "Pague online:",
    address: "https://platform.example.com/pt/payment-request/01940000-0000-7000-8000-000000000010",
  });
  expect(document.pageLabel(1, 1)).toBe("Página 1 de 1");
});

test("writes a fixed request outside any job and schedule, never paid, for a company without a bank account", () => {
  const { iban, bank, ...documents } = EXAMPLE_PLATFORM_CONFIGURATION.documents;
  void [iban, bank];
  const document = writePaymentRequestDocument({
    ...input,
    locale: "en",
    job: null,
    moment: null,
    configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, documents },
    request: {
      ...TEST_PAYMENT_REQUEST,
      kind: { type: "fixed" },
      paid: createMoney(0, "EUR"),
      owed: TEST_PAYMENT_REQUEST.amount,
      sentAt: null,
    },
  });
  expect(document.rows[0]!.values.item).toBe("Payment Request 2026-0007");
  expect(document.totals.map((row) => row.label)).toEqual(["Amount", "To Pay"]);
  expect(document.payment.lines).toEqual(["Reference · 2026-0007"]);
  expect(document.client.right[0]).toEqual({ label: "Date", value: "21/12/2026" });
});
