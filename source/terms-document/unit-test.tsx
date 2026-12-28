import { expect, test } from "vitest";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { TermsDocument } from "@sharadox/platform-web-library/terms-document";

test("prints the terms, one sentence a row, with their version", async () => {
  const words = readDocumentWords("en");
  const bytes = await renderPdf(
    <TermsDocument
      language="en-GB"
      title={words.terms}
      look={readDocumentLook({})}
      company={writeDocumentCompany(EXAMPLE_PLATFORM_CONFIGURATION, words)}
      sentences={["The quotation is valid for 30 days.", "No returns."]}
      version="Version 2027-01"
      pageLabel={words.page}
    />,
  );
  const [page] = await readPdfText(bytes);
  expect(page).toContain("Terms & Conditions\nThe quotation is valid for 30 days.\nNo returns.\nVersion 2027-01");
  expect(page).toContain("Page 1 of 1");
});
