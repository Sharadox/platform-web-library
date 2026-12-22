/** Why an operation opened by an email's link refused. */
export type DocumentLinkRefusalReason = "link-missing" | "return-address-invalid";

/**
 * A refusal of the link operations (`document-link-operation`): `link-missing` (the token is unknown or expired, or
 * opens another kind of thing), `return-address-invalid` (a checkout must return to the platform's own site). The
 * API answers it 409 with its reason.
 *
 * @example
 * throw new DocumentLinkRefusal("link-missing");
 */
export class DocumentLinkRefusal extends Error {
  override name = "DocumentLinkRefusal";
  readonly reason: DocumentLinkRefusalReason;
  constructor(reason: DocumentLinkRefusalReason) {
    super(reason);
    this.reason = reason;
  }
}
