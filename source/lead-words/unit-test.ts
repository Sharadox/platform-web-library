import { expect, test } from "vitest";
import { LEAD_WORDS } from "@sharadox/lead-web-library/lead-words";
import { LEAD_AREA_WORDS, LEAD_SECTIONS, leadScreenWords } from "@sharadox/platform-web-library/lead-words";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { PARTY_WORDS } from "@sharadox/party-web-library/party-words";

test("the Leads area's sections are its four states, in the lead library's words", () => {
  expect(LEAD_SECTIONS.map((section) => section.key)).toEqual(["new", "following-up", "quoted", "lost"]);
  expect(LEAD_SECTIONS.map((section) => section.label.pt)).toEqual(Object.values(LEAD_WORDS.pt.states));
});

test("the lead screens' words explain the platform's refusals and the area's own as well as the lead library's", () => {
  const words = leadScreenWords("pt");
  expect(words.quote).toBe(LEAD_WORDS.pt.quote);
  expect(words.refusals["lead-closed"]).toBe(LEAD_WORDS.pt.refusals["lead-closed"]);
  expect((words.refusals as Record<string, string>).authentication).toBe(PLATFORM_WORDS.refusal.authentication.pt);
  expect((words.refusals as Record<string, string>)["party-missing"]).toBe(PARTY_WORDS.refusal["party-missing"].pt);
  expect((words.refusals as Record<string, string>)["lead-party-missing"]).toBe(
    LEAD_AREA_WORDS.refusal["lead-party-missing"].pt,
  );
});

test("every text is in both languages and nothing is empty", () => {
  for (const group of Object.values(LEAD_AREA_WORDS))
    for (const text of Object.values(group)) {
      expect(text.en.length).toBeGreaterThan(0);
      expect(text.pt.length).toBeGreaterThan(0);
    }
});
