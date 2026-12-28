import type { Party } from "@sharadox/party-web-library/party/type";
import { writeDocumentAddress } from "@sharadox/platform-web-library/document-address-write";
import type { DocumentField } from "@sharadox/platform-web-library/document-field-grid/type";
import type { DocumentWords } from "@sharadox/platform-web-library/document-words/type";

/** The fields that exist, of those given. */
const present = (fields: readonly { label: string; value: string | undefined | null }[]): DocumentField[] =>
  fields.filter((field): field is DocumentField => Boolean(field.value));

/**
 * A document's client block: the Party's name, main email and address (its billing one, else its first) on the left;
 * the document's own dates (`dates`), then the Party's phone and tax number (its country's prefix only when abroad)
 * on the right. What the Party doesn't have is left out.
 *
 * @example
 * writeDocumentClient(client, words, "PT", [{ label: words.date, value: "21/12/2026" }]);
 */
export function writeDocumentClient(
  party: Party,
  words: DocumentWords,
  homeCountryCode: string,
  dates: readonly DocumentField[],
): { left: DocumentField[]; right: DocumentField[] } {
  const address = party.addresses.find((one) => one.billing) ?? party.addresses[0];
  const { taxNumber } = party;
  return {
    left: present([
      { label: words.name, value: party.name },
      { label: words.email, value: party.emails[0] },
      { label: words.address, value: address && writeDocumentAddress(address, homeCountryCode) },
    ]),
    right: present([
      ...dates,
      { label: words.telephone, value: party.telephones[0] },
      {
        label: words.clientTaxNumber,
        value:
          taxNumber &&
          (taxNumber.countryCode === homeCountryCode ? taxNumber.value : `${taxNumber.countryCode} ${taxNumber.value}`),
      },
    ]),
  };
}
