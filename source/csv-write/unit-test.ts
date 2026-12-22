import { expect, test } from "vitest";
import { writeCsv } from "@sharadox/platform-web-library/csv-write";

test("rows as CSV: a byte order mark for spreadsheets, commas, CRLF line ends", () => {
  expect(
    writeCsv([
      ["Number", "Total"],
      ["FT 2027/14", "125.00"],
    ]),
  ).toBe("\uFEFFNumber,Total\r\nFT 2027/14,125.00\r\n");
});

test("a cell with a comma, a quote or a line break is quoted, its quotes doubled", () => {
  expect(writeCsv([['Pires, "Luís"', "two\nlines"]])).toBe('\uFEFF"Pires, ""Luís""","two\nlines"\r\n');
});

test("text a spreadsheet would run as a formula is kept as text; negative amounts stay numbers", () => {
  expect(writeCsv([["=SUM(A1)", "+351", "@home", "-12.50", "-x"]])).toBe("\uFEFF'=SUM(A1),'+351,'@home,-12.50,'-x\r\n");
});
