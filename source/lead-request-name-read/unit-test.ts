import { expect, test } from "vitest";
import { readLeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read";

const WORDS = {
  en: {
    "platform.lead_request.sofas": "Sofas & Armchairs",
    "platform.lead_request.other": "Others",
    "platform.task_type.sewing": "Sewing",
  },
  pt: { "platform.lead_request.sofas": "Sofás & Cadeirões", "platform.lead_request.other": "Outros" },
};

test("each request's key, and its name in every language, to its name in the screen's language", () => {
  expect(readLeadRequestNames(WORDS, "en")).toEqual({
    sofas: "Sofas & Armchairs",
    other: "Others",
    "sofas & armchairs": "Sofas & Armchairs",
    others: "Others",
    "sofás & cadeirões": "Sofas & Armchairs",
    outros: "Others",
  });
  expect(readLeadRequestNames(WORDS, "pt").sofas).toBe("Sofás & Cadeirões");
});

test("a request without words in the screen's language, or no configuration words at all: none", () => {
  expect(readLeadRequestNames({ pt: { "platform.lead_request.beds": "Camas" } }, "en")).toEqual({});
  expect(readLeadRequestNames({}, "pt")).toEqual({});
  expect(readLeadRequestNames({ en: { "platform.lead_request.beds": "Beds" }, pt: {} }, "en")).toEqual({
    beds: "Beds",
  });
});
