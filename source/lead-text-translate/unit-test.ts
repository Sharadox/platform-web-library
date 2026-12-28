import { expect, test } from "vitest";
import { translateLeadText } from "@sharadox/platform-web-library/lead-text-translate";

// What the booking form sends (luis-pires-decor-web-library's booking-lead-send): its labels in the staff's Portuguese.
const BOOKING = [
  "Nome: Flow Test Four",
  "Organização: Casa Azul",
  "Email: administration+client@sharadox.com",
  "Telefone: 912 345 678",
  "Pedidos: Estofos, Cortinados",
  "Local: Almancil",
  "Língua: en",
  "",
  "Nome: the visitor's own words stay as they are.",
].join("\n");

test("in the English screens, the booking form's labels (and its language) in English; the message untouched", () => {
  expect(translateLeadText(BOOKING, "en")).toBe(
    [
      "Name: Flow Test Four",
      "Organization: Casa Azul",
      "Email: administration+client@sharadox.com",
      "Telephone: 912 345 678",
      "Requests: Estofos, Cortinados",
      "Place: Almancil",
      "Language: English",
      "",
      "Nome: the visitor's own words stay as they are.",
    ].join("\n"),
  );
});

test("in the Portuguese screens, English labels in Portuguese; Portuguese ones as they are", () => {
  expect(translateLeadText("Name: Ana\nLanguage: pt\nPlace: Faro", "pt")).toBe(
    "Nome: Ana\nLíngua: Português\nLocal: Faro",
  );
  expect(translateLeadText(BOOKING, "pt").split("\n")[6]).toBe("Língua: Inglês");
});

test("a text without the form's lines, or a label it doesn't know, stays as it is", () => {
  expect(translateLeadText("Please call me tomorrow.", "en")).toBe("Please call me tomorrow.");
  expect(translateLeadText("Cor: azul\nLíngua: de", "en")).toBe("Cor: azul\nLanguage: de");
});

// The booking form's choices by key ("Pedidos: sofas, curtains"); older leads have their Portuguese names.
const REQUESTS = { sofas: "Sofas & Armchairs", "sofás & cadeirões": "Sofas & Armchairs", curtains: "Curtains" };

test("the requests by key, named in the screen's language; old ones by name too; any other as it is", () => {
  expect(translateLeadText("Pedidos: sofas, curtains\nLíngua: pt", "en", REQUESTS)).toBe(
    "Requests: Sofas & Armchairs, Curtains\nLanguage: Portuguese",
  );
  expect(translateLeadText("Pedidos: Sofás & Cadeirões, Estofos", "en", REQUESTS)).toBe(
    "Requests: Sofas & Armchairs, Estofos",
  );
  // Only the requests line: another line's value that happens to be a key stays.
  expect(translateLeadText("Local: curtains", "en", REQUESTS)).toBe("Place: curtains");
});
