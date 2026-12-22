import { expect, test } from "vitest";
import { PLATFORM_EMAIL_WORDS, readEmailWords } from "@sharadox/platform-web-library/email-words";

test("writes every email in English and Portuguese, in Title Case subjects ending with their number", () => {
  const values = {
    company: "Example",
    number: "LPD-2027-0001",
    title: "Sala",
    amount: "10,00 €",
    date: "21/12/2026",
    time: "10:00",
    name: "Ana",
  };
  for (const words of Object.values(PLATFORM_EMAIL_WORDS)) {
    expect(Object.keys(words.emails)).toEqual(Object.keys(PLATFORM_EMAIL_WORDS.en.emails));
    for (const [identifier, text] of Object.entries(words.emails)) {
      const subject = text.subject(values);
      expect(subject, identifier).toMatch(/^[A-ZÀ-Ú]/);
      expect(text.heading(values), identifier).not.toBe("");
      expect(text.paragraphs(values).length, identifier).toBeGreaterThan(0);
      expect(text.action, identifier).not.toBe("");
      // Without the optional values, nothing is left dangling.
      expect(text.subject({ company: "Example" }), identifier).not.toMatch(/ · $/);
      expect(text.paragraphs({ company: "Example" }).join(" "), identifier).not.toMatch(/""/);
    }
  }
  expect(PLATFORM_EMAIL_WORDS.en.emails["quotation-sent"].subject(values)).toBe("Your Quotation · LPD-2027-0001");
  expect(PLATFORM_EMAIL_WORDS.pt.emails["quotation-sent"].subject(values)).toBe("O Seu Orçamento · LPD-2027-0001");
  expect(PLATFORM_EMAIL_WORDS.pt.emails["appointment-confirmed"].subject(values)).toBe(
    "Visita Confirmada · 21/12/2026",
  );
  expect(PLATFORM_EMAIL_WORDS.en.emails["appointment-reminder"].subject(values)).toBe("Visit Tomorrow · 10:00");
  expect(PLATFORM_EMAIL_WORDS.en.emails["review-request"].subject(values)).toBe("How Did We Do?");
});

test("reads Portuguese for every Portuguese tag and English otherwise", () => {
  expect(readEmailWords("pt-BR")).toBe(PLATFORM_EMAIL_WORDS.pt);
  expect(readEmailWords("de")).toBe(PLATFORM_EMAIL_WORDS.en);
});
