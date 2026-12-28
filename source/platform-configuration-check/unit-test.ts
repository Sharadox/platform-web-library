import { expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import {
  checkPlatformConfiguration,
  readPlatformConfigurationProblems,
} from "@sharadox/platform-web-library/platform-configuration-check";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

const example = EXAMPLE_PLATFORM_CONFIGURATION;
const problems = (change: (configuration: PlatformConfiguration) => PlatformConfiguration) =>
  readPlatformConfigurationProblems(change(structuredClone({ ...example, paymentMethods: undefined }) as never));

test("the example is a sound configuration", () => {
  expect(readPlatformConfigurationProblems(example)).toEqual([]);
  expect(() => checkPlatformConfiguration(example)).not.toThrow();
});

test("names the application, the company's clock, money and languages that can't be", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      application: { identifier: "Example Platform", parentIdentifier: "", rolePrefix: "Platform" },
      company: { ...configuration.company, timeZone: "Mars/Olympus", currency: "euro", locales: [] },
    })),
  ).toEqual([
    'application.identifier "Example Platform" is not kebab-case',
    'application.parentIdentifier "" is not kebab-case',
    'application.rolePrefix "Platform" is not kebab-case',
    'company.timeZone "Mars/Olympus" is not a time zone',
    'company.currency "euro" is not an ISO 4217 code',
    "company.locales is empty",
    'previewStaff."administration+workshop@sharadox.com" costs in "EUR", not the company\'s "euro"',
  ]);
});

test("names identifiers used but never declared, and those declared twice", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      company: { ...configuration.company, defaultTaxRate: "zero" },
      taxRates: [...configuration.taxRates, { identifier: "reduced-6", basisPoints: 600 }],
      roles: [
        ...configuration.roles,
        { identifier: "example-platform-ban", actions: {} },
        { identifier: "example-platform-index", actions: {} },
        { identifier: "index", actions: {} },
        { identifier: "workshop", actions: {} },
        { identifier: "helper", actions: { spaceship: ["read"], job: ["approve" as never], priority: ["read"] } },
      ],
      ownerRoles: ["boss"],
      taskTypes: [...configuration.taskTypes, { identifier: "ironing", roles: ["ironer"] }],
      workTypes: [
        ...configuration.workTypes!,
        { identifier: "sewing", taskTypes: [] },
        { identifier: "Ironing", taskTypes: ["ironing", "pressing"] },
      ],
      previewAccounts: [{ name: "Ironer", identifier: "ironer", email: "ironer@example.com", roles: ["ironer"] }],
      previewStaff: [
        { email: "ironer@example.com", workTypes: ["ironing", "sewing"], hourlyCost: createMoney(1200, "USD") },
        { email: "IRONER@example.com", workTypes: [] },
      ],
    })),
  ).toEqual([
    'taxRates declares "reduced-6" twice',
    'company.defaultTaxRate "zero" is not a declared tax rate',
    'roles declares "workshop" twice',
    'roles declares "example-platform-ban", which the account system sets up itself',
    'roles declares "example-platform-index", the Index Role, whose Actions are the platform\'s own',
    'roles declares "index", which the account site\'s Application has',
    'roles."helper" permits "spaceship:read", which is not a platform Action\'s way',
    'roles."helper" permits "job:approve", which is not a platform Action\'s way',
    'roles."helper" permits "priority:read", which is not a platform Action\'s way',
    'ownerRoles names "boss", which is not a declared Role',
    'taskTypes."ironing" names "ironer", which is not a declared Role',
    'previewAccounts."ironer" names "ironer", which is not a declared Role',
    'workTypes declares "sewing" twice',
    'workTypes."Ironing" is not kebab-case',
    'workTypes."Ironing" names "pressing", which is not a declared task type',
    'previewStaff."ironer@example.com" names "ironing", which is not a declared work type',
    'previewStaff."ironer@example.com" costs in "USD", not the company\'s "EUR"',
    'previewStaff declares "ironer@example.com" twice',
  ]);
});

test("names schedules that don't add up, clocks that can't be read and empty lists", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      warehouses: [
        { identifier: "workshop", locations: ["A-01", "A-01"] },
        { identifier: "workshop", locations: [] },
      ],
      vehicles: [
        { plate: "02-TU-81", name: "Van" },
        { plate: "02-tu-81", name: "Van" },
        { plate: "?", name: "Van" },
      ],
      paymentSchedule: [{ key: "deposit", basisPoints: 3000, when: "acceptance" }],
      reminders: { ...configuration.reminders, quietHours: ["9pm", "09:00"] },
      scheduling: {
        ...configuration.scheduling,
        workdays: [],
        hours: ["09:00", "25:00"],
        closures: [
          { from: "2027-08-01", to: "2027-08-15" },
          { from: "2027-12-24", to: "2027-12-20" },
          { from: "1 August", to: "2027-08-15" },
          { from: "2027-08-01", to: "2027-13-01" },
        ],
      },
      referral: { ...configuration.referral, defaultWays: [] },
    })),
  ).toEqual([
    'warehouses declares "workshop" twice',
    'warehouses."workshop" declares the location "A-01" twice',
    'vehicles."?" is not a vehicle (a name of 1 to 100 characters, a plate of 2 to 20 letters and digits)',
    'vehicles declares the plate "02-TU-81" twice',
    "paymentSchedule adds up to 3000 basis points, not 10000",
    'reminders.quietHours "9pm" is not a time of day (hh:mm)',
    "scheduling.workdays is empty",
    'scheduling.hours "25:00" is not a time of day (hh:mm)',
    'scheduling.closures "2027-12-24" to "2027-12-20" is not a range of days (yyyy-mm-dd, the first not after the last)',
    'scheduling.closures "1 August" to "2027-08-15" is not a range of days (yyyy-mm-dd, the first not after the last)',
    'scheduling.closures "2027-08-01" to "2027-13-01" is not a range of days (yyyy-mm-dd, the first not after the last)',
    "referral.defaultWays is empty",
  ]);
});

test("throws every problem at once", () => {
  expect(() =>
    checkPlatformConfiguration({ ...example, company: { ...example.company, locales: [], currency: "x" } }),
  ).toThrow(
    "The platform's configuration can't be used:\n- company.currency \"x\" is not an ISO 4217 code\n- company.locales is empty",
  );
});

test("optional lists may be left out", () => {
  const withoutPreview: PlatformConfiguration = { ...example };
  delete withoutPreview.previewAccounts;
  delete withoutPreview.workTypes;
  delete withoutPreview.vehicles;
  delete withoutPreview.previewStaff;
  expect(
    readPlatformConfigurationProblems({
      ...withoutPreview,
      roles: [{ identifier: "helper", actions: { job: undefined } }],
      ownerRoles: ["helper", "example-platform-index"],
      taskTypes: [],
    }),
  ).toEqual([]);
});

test("names terms and documents that can't be printed", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      documents: {
        ...configuration.documents,
        terms: { version: "Version 1", placeholder: true, texts: { pt: ["Válido por 30 dias."], en: [] } },
        branding: { fontFamily: "Geist", fonts: [{ family: "Inter", faces: [{ source: "inter.ttf" }] }] },
      },
    })),
  ).toEqual([
    'documents.terms.version "Version 1" is not kebab-case',
    'documents.terms.texts has no terms in "en"',
    'documents.branding.fontFamily "Geist" is not one of documents.branding.fonts',
  ]);
});

test("names a count to carry on that starts again each year, or isn't a count", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      quotation: { ...configuration.quotation, continueFrom: { quotation: 53, job: 1.5 } },
    })),
  ).toEqual([
    'quotation.continueFrom.job "1.5" is not a whole number of 0 or more',
    "quotation.continueFrom.job carries on a yearly count (quotation.numbering.job), which starts again each year",
    "quotation.continueFrom.quotation carries on a yearly count (quotation.numbering.quotation), which starts again each year",
  ]);
});

test("names a numbering style that is neither a name nor a code, and a payment request format that can't be written", () => {
  expect(
    problems((configuration) => ({
      ...configuration,
      quotation: {
        ...configuration.quotation,
        numbering: {
          ...configuration.quotation.numbering,
          style: "short" as never,
          paymentRequest: { prefix: "", yearly: true, digits: 0, separator: " " },
        },
      },
    })),
  ).toEqual([
    'quotation.numbering.style "short" is neither "name" nor "code"',
    'quotation.numbering.paymentRequest writes numbers a payment request can\'t hold (letters, digits, "/", "." and "-", digits from 1)',
  ]);
  expect(
    problems((configuration) => ({
      ...configuration,
      quotation: {
        ...configuration.quotation,
        numbering: {
          ...configuration.quotation.numbering,
          style: "code",
          paymentRequest: { prefix: "", yearly: true, digits: 1, separator: "/" },
        },
      },
    })),
  ).toEqual([]);
  expect(
    problems((configuration) => ({
      ...configuration,
      quotation: {
        ...configuration.quotation,
        numbering: { ...configuration.quotation.numbering, paymentRequest: { prefix: "PP-", yearly: true, digits: 4 } },
      },
    })),
  ).toEqual([]);
});
