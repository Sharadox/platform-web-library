import { expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { writePlatformEmail } from "@sharadox/platform-web-library/platform-email-write";
import { TEST_DOCUMENT_LOGO } from "@sharadox/platform-web-library/test-document-logo";

test("writes an email in the company's look, with its rows, its action row and its legal footer", () => {
  const email = writePlatformEmail(EXAMPLE_PLATFORM_CONFIGURATION, {
    identifier: "payment-requested",
    locale: "pt",
    values: { number: "2027-0007", amount: "451,25 €", date: "28/12/2026" },
    rows: [{ label: "Valor", value: "451,25 €" }],
    address: "https://platform.example.com/pt/payment-request/1?link=abc",
  });
  expect(email.subject).toBe("Pedido de Pagamento · 2027-0007");
  expect(email.html).toContain('lang="pt-PT"');
  expect(email.html).toContain("Pedimos 451,25 € até 28/12/2026.");
  expect(email.html).toContain('href="https://platform.example.com/pt/payment-request/1?link=abc"');
  expect(email.html).toContain("Pagar Online");
  expect(email.html).toContain("Example Workshop, Lda.");
  expect(email.html).not.toContain("cid:logo");
  expect(email.inlineImages).toEqual([]);
  expect(email.text).toBe(
    [
      "Pedido de Pagamento",
      "",
      "Pedimos 451,25 € até 28/12/2026. O pedido segue em anexo, com os nossos dados bancários.",
      "",
      "Valor: 451,25 €",
      "Pagar Online: https://platform.example.com/pt/payment-request/1?link=abc",
      "",
      "Com os melhores cumprimentos,",
      "Example Workshop",
      "",
      "Example Workshop, Lda. · Rua do Comércio 1, 8135-000 Almancil · NIPC 501964843 · Registada na Conservatória do Registo Comercial de Loulé · Capital Social 5 000,00 € · example.com",
    ].join("\n"),
  );
});

test("carries the logos as inline images, and tells how to turn an optional email off", () => {
  const { company, documents } = EXAMPLE_PLATFORM_CONFIGURATION;
  const configuration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    company: { ...company, address: { ...company.address, countryCode: "ES" } },
    documents: {
      ...documents,
      website: "https://example.com",
      branding: { logo: { ...TEST_DOCUMENT_LOGO, dark: TEST_DOCUMENT_LOGO.light }, wordmark: true },
    },
  };
  const email = writePlatformEmail(configuration, {
    identifier: "review-request",
    locale: "en",
    values: {},
    optional: true,
  });
  expect(email.subject).toBe("How Did We Do?");
  expect(email.html).toContain("cid:logo-dark");
  expect(email.inlineImages.map((image) => [image.id, image.filename, image.contentType])).toEqual([
    ["logo", "logo.png", "image/png"],
    ["logo-dark", "logo-dark.png", "image/png"],
  ]);
  expect(email.text).toContain("Don't want these emails?");
  expect(email.text).toContain("https://example.com");
  expect(email.text).not.toContain(": undefined");

  const lightOnly = writePlatformEmail(
    { ...configuration, documents: { ...configuration.documents, branding: { logo: TEST_DOCUMENT_LOGO } } },
    { identifier: "review-request", locale: "en", values: {}, rows: [{ label: "Lines", value: ["One", "Two"] }] },
  );
  expect(lightOnly.inlineImages.map((image) => image.id)).toEqual(["logo"]);
  expect(lightOnly.text).toContain("Lines: One, Two");
});
