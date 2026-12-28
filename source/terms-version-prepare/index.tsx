import { createTermsVersion } from "@sharadox/work-web-library/terms-version-create";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { TermsDocument } from "@sharadox/platform-web-library/terms-document";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Records the configuration's current terms (`documents.terms`) in each of the company's languages once: its PDF
 * rendered (`TermsDocument`) and kept (the file thing `terms`), and a `terms_version` with that PDF's SHA-256, which
 * each acceptance proves. A version already recorded in a language is left as it is (a version never changes: new
 * terms are a new version). Answers each language's version id. `preparePlatform` runs it on every deploy.
 *
 * @example
 * const { pt } = await prepareTermsVersions(server); // the terms_version new Portuguese quotations carry
 */
export function prepareTermsVersions(server: PlatformServer): Promise<Record<string, string>> {
  const { company, documents } = server.configuration;
  const { version, texts } = documents.terms;
  return inTransaction(server.database, async (database) => {
    const ids: Record<string, string> = {};
    for (const locale of company.locales) {
      const recorded = await database
        .selectFrom("terms_version")
        .select("id")
        .where("identifier", "=", version)
        .where("locale_identifier", "=", locale)
        .executeTakeFirst();
      if (recorded) {
        ids[locale] = recorded.id;
        continue;
      }
      const words = readDocumentWords(locale);
      const bytes = await renderPdf(
        <TermsDocument
          language={words.locale}
          title={words.terms}
          look={readDocumentLook(documents.branding)}
          company={writeDocumentCompany(server.configuration, words)}
          sentences={texts[locale]!}
          version={words.version(version)}
          pageLabel={words.page}
        />,
      );
      const { fileId, sha256 } = await storeDocumentFile(server, database, {
        thing: "terms",
        bytes,
        name: `${words.terms} ${version}.pdf`,
      });
      ids[locale] = await createTermsVersion(database, {
        identifier: version,
        localeIdentifier: locale,
        sha256,
        fileId,
      });
    }
    return ids;
  });
}
