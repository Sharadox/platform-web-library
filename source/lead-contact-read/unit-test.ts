import { expect, test } from "vitest";
import { readLeadContact } from "@sharadox/platform-web-library/lead-contact-read";

test("a booking's lines give the name, the Email and the telephone", () => {
  expect(
    readLeadContact("Nome: Ana Silva\nOrganização: Casa\nEmail: ana@example.com\nTelefone: +351 912 345 678\n\nOlá: x"),
  ).toEqual({ name: "Ana Silva", email: "ana@example.com", telephone: "+351 912 345 678" });
  expect(readLeadContact("Name: Rui\nE-mail: rui@example.com")).toMatchObject({
    name: "Rui",
    email: "rui@example.com",
  });
});

test("without the lines, any email address in the text; nothing found is null", () => {
  expect(readLeadContact("Please write to me at maria@example.pt about curtains.")).toEqual({
    name: null,
    email: "maria@example.pt",
    telephone: null,
  });
  expect(readLeadContact("Email: not an address")).toEqual({ name: null, email: null, telephone: null });
});
