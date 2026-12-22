/**
 * Saves a text as a CSV file in the browser, under its name (an export's `fileName`), freeing its address after.
 *
 * @example
 * downloadFile("time-2026-12-01-2026-12-31.csv", text);
 */
export function downloadFile(fileName: string, text: string): void {
  const address = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(address);
}
