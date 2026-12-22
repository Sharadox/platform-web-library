import { expect, test } from "vitest";
import {
  CLIENT_LIST_SECTIONS,
  CLIENT_SECTIONS,
  CLIENT_WORDS,
  saySections,
} from "@sharadox/platform-web-library/client-words";

test("the Clients area's sections are Clients, Suppliers and Referrers; a party's page has five", () => {
  expect(CLIENT_LIST_SECTIONS.map((section) => section.key)).toEqual(["clients", "suppliers", "referrers"]);
  expect(CLIENT_SECTIONS.map((section) => section.key)).toEqual(["details", "account", "jobs", "payments", "notes"]);
  expect(saySections(CLIENT_LIST_SECTIONS, "pt")).toEqual([
    { key: "clients", label: "Clientes" },
    { key: "suppliers", label: "Fornecedores" },
    { key: "referrers", label: "Referenciadores" },
  ]);
});

test("every text is in both languages and nothing is empty", () => {
  for (const group of Object.values(CLIENT_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
