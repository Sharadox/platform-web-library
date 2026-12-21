import { writeDocumentAddress } from "@sharadox/platform-web-library/document-address-write";
import type { DocumentCompany } from "@sharadox/platform-web-library/document-company-write/type";
import type { DocumentWords } from "@sharadox/platform-web-library/document-words/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * The company as its documents write it, from the configuration: the company block (website, email, phone, address,
 * tax number and IBAN, each only when given) and the footer with the legal name, the registered office (the
 * company's address unless told) and the tax number on one line, the registry and the share capital on the next
 * (Código das Sociedades Comerciais, art. 171), so the page number beside them keeps its room.
 *
 * @example
 * const company = writeDocumentCompany(server.configuration, readDocumentWords("pt"));
 */
export function writeDocumentCompany(
  { company, documents }: Pick<PlatformConfiguration, "company" | "documents">,
  words: DocumentWords,
): DocumentCompany {
  const country = company.address.countryCode;
  const lines = [
    { label: words.website, value: documents.website },
    { label: words.email, value: documents.email },
    { label: words.telephone, value: documents.telephone },
    { label: words.address, value: writeDocumentAddress(company.address, country) },
    { label: words.taxNumber, value: company.taxNumber },
    { label: words.iban, value: documents.iban },
  ].filter((line): line is { label: string; value: string } => line.value !== undefined);
  const line = (parts: readonly (string | undefined)[]) => parts.filter(Boolean).join(" · ");
  const footer = [
    line([
      documents.legalName,
      writeDocumentAddress(documents.registeredOffice ?? company.address, country),
      `${words.taxNumber} ${company.taxNumber}`,
    ]),
    line([
      documents.registry && `${words.registry} ${documents.registry}`,
      documents.shareCapital && `${words.shareCapital} ${documents.shareCapital}`,
    ]),
  ]
    .filter(Boolean)
    .join("\n");
  return { name: company.name, ...(documents.branding.logo ? { logo: documents.branding.logo } : {}), lines, footer };
}
