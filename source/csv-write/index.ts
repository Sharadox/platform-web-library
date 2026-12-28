/** A cell a spreadsheet would read as a formula (but not a plain negative number). */
const FORMULA = /^[=+\-@\t\r]/;
const NUMBER = /^-?\d+(\.\d+)?$/;

/** One cell: kept as text when it would run as a formula, quoted when it holds a comma, a quote or a line break. */
function writeCell(value: string): string {
  const safe = FORMULA.test(value) && !NUMBER.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/**
 * Rows as a CSV file's text (RFC 4180: commas, CRLF line ends, quoted cells where needed), with a byte order mark so
 * spreadsheets read it as UTF-8, and any cell that would run as a formula kept as text (`'=…`): what an accountant
 * opens.
 *
 * @example
 * writeCsv([["Number", "Total"], ["FT 2027/14", "125.00"]]); // "\uFEFFNumber,Total\r\nFT 2027/14,125.00\r\n"
 */
export function writeCsv(rows: readonly (readonly string[])[]): string {
  return `\uFEFF${rows.map((row) => `${row.map(writeCell).join(",")}\r\n`).join("")}`;
}
