import { emailLayout } from "@sharadox/email-web-library/email-layout";
import { writeWebsiteAddress } from "@sharadox/platform-web-library/website-address-write";
import type { EmailRow } from "@sharadox/email-web-library/email-layout/type";
import type { InlineImage } from "@sharadox/email-web-library/email-message/type";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { readEmailWords } from "@sharadox/platform-web-library/email-words";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformEmail, PlatformEmailInput } from "@sharadox/platform-web-library/platform-email-write/type";

const png = (id: string, content: Uint8Array): InlineImage => ({
  id,
  filename: `${id}.png`,
  contentType: "image/png",
  content,
});

/**
 * Writes one of the platform's emails in the company's look (email-web-library's one layout): its logo (and the white
 * one for dark themes) from `documents.branding`, the subject, heading and paragraphs in the email's language, its
 * rows, a row leading to its page (email-web-library's layout has no button: the row is its link), the closing with the
 * company's name, and its legal details and site as the signature; an optional email says at its foot how to turn it
 * off. The plain-text version says the same.
 *
 * @example
 * const { subject, html, text, inlineImages } = writePlatformEmail(configuration, { identifier: "quotation-sent", locale: "pt", values: { number }, address });
 */
export function writePlatformEmail(
  configuration: PlatformConfiguration,
  { identifier, locale, values, rows = [], address, optional = false }: PlatformEmailInput,
): PlatformEmail {
  const { company, documents } = configuration;
  const words = readEmailWords(locale);
  const email = words.emails[identifier];
  const filled = { ...values, company: company.name };
  const heading = email.heading(filled);
  const paragraphs = [...email.paragraphs(filled), ...(optional ? [words.disable] : [])];
  const allRows: EmailRow[] = [...rows, ...(address ? [{ label: email.action, value: address, href: address }] : [])];
  const legal = writeDocumentCompany(configuration, readDocumentWords(locale)).footer.split("\n")[0]!;
  const site = writeWebsiteAddress(documents.website);
  const { logo, wordmark } = documents.branding;
  const html = emailLayout(
    {
      language: words.locale,
      preview: paragraphs[0]!,
      eyebrow: company.name,
      heading,
      paragraphs,
      rows: allRows,
      closing: words.closing,
    },
    {
      name: company.name,
      ...(logo ? { logo: { width: logo.width, height: logo.height } } : {}),
      ...(wordmark ? { wordmark } : {}),
      signature: [{ text: legal }, { text: documents.website, href: site }],
    },
    { light: Boolean(logo), dark: Boolean(logo?.dark) },
  );
  const text = [
    heading,
    "",
    ...paragraphs.flatMap((paragraph, index) => (index ? ["", paragraph] : [paragraph])),
    ...(allRows.length
      ? [
          "",
          ...allRows.map((row) => `${row.label}: ${typeof row.value === "string" ? row.value : row.value.join(", ")}`),
        ]
      : []),
    "",
    words.closing,
    company.name,
    "",
    `${legal} · ${documents.website}`,
  ].join("\n");
  return {
    subject: email.subject(filled),
    html,
    text,
    inlineImages: logo ? [png("logo", logo.light), ...(logo.dark ? [png("logo-dark", logo.dark)] : [])] : [],
  };
}
