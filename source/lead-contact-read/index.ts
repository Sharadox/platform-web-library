import type { LeadContact } from "@sharadox/platform-web-library/lead-contact-read/type";

/** A line `<label>: <value>` of a lead's text, its value, for any of the labels. */
function lineValue(text: string, labels: readonly string[]): string | null {
  for (const line of text.split("\n")) {
    const found = /^\s*([^:]+):\s*(.+?)\s*$/.exec(line);
    if (found && labels.includes(found[1]!.trim().toLowerCase())) return found[2]!;
  }
  return null;
}

/** An email address anywhere in a text. */
const EMAIL = /[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+/;

/**
 * Who a lead is from, read from its text: the booking form's lines (`Nome:`, `Email:`, `Telefone:`, or their English
 * labels), else any email address in it; what isn't there is null. What Make a Quotation matches an existing client
 * by, or makes the new client from.
 *
 * @example
 * readLeadContact("Nome: Ana Silva\nEmail: ana@example.com"); // { name: "Ana Silva", email: "ana@example.com", telephone: null }
 */
export function readLeadContact(text: string): LeadContact {
  return {
    name: lineValue(text, ["nome", "name"]),
    email: lineValue(text, ["email", "e-mail"])?.match(EMAIL)?.[0] ?? text.match(EMAIL)?.[0] ?? null,
    telephone: lineValue(text, ["telefone", "telephone", "phone"]),
  };
}
