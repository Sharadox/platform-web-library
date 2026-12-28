import { expect, test } from "vitest";
import { CLIENT_WORDS, CLIENT_LIST_SECTIONS, CLIENT_SECTIONS } from "@sharadox/platform-web-library/client-words";
import { CONFIGURATION_WORDS, CONFIGURATION_SECTIONS } from "@sharadox/platform-web-library/configuration-words";
import { PLATFORM_DOCUMENT_WORDS } from "@sharadox/platform-web-library/document-words";
import { PLATFORM_EMAIL_WORDS } from "@sharadox/platform-web-library/email-words";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { HOME_WORDS } from "@sharadox/platform-web-library/home-words";
import { JOB_WORDS, JOB_SECTIONS } from "@sharadox/platform-web-library/job-words";
import { LEAD_AREA_WORDS, LEAD_SECTIONS } from "@sharadox/platform-web-library/lead-words";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { REFERRAL_AREA_WORDS } from "@sharadox/platform-web-library/referral-area-words";
import { REFUSAL_WORDS } from "@sharadox/platform-web-library/refusal-words";
import { REPORT_WORDS } from "@sharadox/platform-web-library/report-words";
import { SCHEDULE_AREA_WORDS, SCHEDULE_SECTIONS } from "@sharadox/platform-web-library/schedule-area-words";
import { STOCK_AREA_WORDS, STOCK_SECTIONS } from "@sharadox/platform-web-library/stock-area-words";
import { WORK_AREA_WORDS, WORK_SECTIONS, WORK_JOB_SECTIONS } from "@sharadox/platform-web-library/work-area-words";

/** Every text in a value: its strings, however deep. */
function texts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(texts);
  return [];
}

test("the screens and emails call the product the Application, never the Platform (owner's decision 2026-12-25)", () => {
  const all = texts([
    CLIENT_WORDS,
    CLIENT_LIST_SECTIONS,
    CLIENT_SECTIONS,
    CONFIGURATION_WORDS,
    CONFIGURATION_SECTIONS,
    PLATFORM_DOCUMENT_WORDS,
    PLATFORM_EMAIL_WORDS,
    FEED_WORDS,
    FINANCE_WORDS,
    HOME_WORDS,
    JOB_WORDS,
    JOB_SECTIONS,
    LEAD_AREA_WORDS,
    LEAD_SECTIONS,
    PLATFORM_WORDS,
    REFERRAL_AREA_WORDS,
    REFUSAL_WORDS,
    REPORT_WORDS,
    SCHEDULE_AREA_WORDS,
    SCHEDULE_SECTIONS,
    STOCK_AREA_WORDS,
    STOCK_SECTIONS,
    WORK_AREA_WORDS,
    WORK_SECTIONS,
    WORK_JOB_SECTIONS,
  ]);
  expect(all.length).toBeGreaterThan(500);
  expect(all.filter((text) => /platform|plataforma/i.test(text))).toEqual([]);
  expect(PLATFORM_WORDS.area.main).toEqual({ en: "Application", pt: "Aplicação" });
});
