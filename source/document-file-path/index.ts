/**
 * Where a stored document's PDF (a quotation, the terms, an invoice) is downloaded: the site's file route,
 * `/file/<file id>.pdf`, the address the Finance area's invoices open too.
 *
 * @example
 * documentFilePath(quotation.file.fileId); // "/file/0195f3c2-….pdf"
 */
export function documentFilePath(fileId: string): string {
  return `/file/${fileId}.pdf`;
}
