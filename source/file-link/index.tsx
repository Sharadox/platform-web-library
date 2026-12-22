import Link from "next/link";
import type { ButtonLinkProperties } from "@sharadox/interface-web-library/button/type";

/**
 * A link to a stored file (`/file/<id>.pdf`, a document to download): next/link's `Link` that never prefetches, as
 * the file answers with a redirect to storage that Next.js' prefetch can't follow (CORS); for `Button`'s `link`.
 *
 * @example
 * <Button href={documentFilePath(fileId)} link={FileLink}>PDF</Button>
 */
export function FileLink(properties: ButtonLinkProperties) {
  return <Link {...properties} prefetch={false} />;
}

/**
 * Whether an address is a stored file's (`/file/…`), which a link must never prefetch.
 *
 * @example
 * isFileAddress("/file/018f….pdf"); // true
 */
export function isFileAddress(href: string) {
  return href.startsWith("/file/");
}
