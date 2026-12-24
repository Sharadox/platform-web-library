import { expect, test } from "vitest";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

test("writes the company block and the legal footer from the configuration", () => {
  expect(writeDocumentCompany(EXAMPLE_PLATFORM_CONFIGURATION, readDocumentWords("pt"))).toEqual({
    name: "Example Workshop",
    lines: [
      { label: "Site", value: "example.com" },
      { label: "Email", value: "contact@example.com" },
      { label: "Telefone", value: "+351 289 000 000" },
      { label: "Morada", value: "Rua do Comércio 1, 8135-000 Almancil" },
      { label: "NIPC", value: "501964843" },
      { label: "IBAN", value: "PT50 0002 0123 1234 5678 9015 4" },
      { label: "Banco", value: "Example Bank" },
    ],
    footer:
      "Example Workshop, Lda. · Rua do Comércio 1, 8135-000 Almancil · NIPC 501964843 · Registada na Conservatória do Registo Comercial de Loulé · Capital Social 5 000,00 €",
  });
});

test("leaves out what the company didn't give, and names its registered office", () => {
  const { telephone, iban, bank, registry, shareCapital, ...documents } = EXAMPLE_PLATFORM_CONFIGURATION.documents;
  void [telephone, iban, bank, registry, shareCapital];
  const configuration: PlatformConfiguration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    documents: {
      ...documents,
      registeredOffice: {
        line1: "Avenida 5",
        line2: "2.º",
        postalCode: "1000-001",
        locality: "Lisboa",
        countryCode: "PT",
      },
    },
  };
  const company = writeDocumentCompany(configuration, readDocumentWords("en"));
  expect(company.lines.map((line) => line.label)).toEqual(["Website", "Email", "Address", "NIPC"]);
  expect(company.footer).toBe("Example Workshop, Lda. · Avenida 5, 2.º, 1000-001 Lisboa · NIPC 501964843");
});
