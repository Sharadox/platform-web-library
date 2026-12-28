import { WAYS } from "@sharadox/account-web-library/way";
import { normalizeVehicle } from "@sharadox/schedule-web-library/vehicle-normalize";
import { PLATFORM_ACTIONS, platformBanRole, platformIndexRole } from "@sharadox/platform-web-library/platform-action";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TIME_OF_DAY = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

/** Every declared way of the platform's Actions, as `action:way`. */
const DECLARED_WAYS = new Set(
  PLATFORM_ACTIONS.flatMap((action) =>
    WAYS.filter((way) => action.ways[way]).map((way) => `${action.identifier}:${way}`),
  ),
);

/** Whether the runtime knows a time zone. */
const isTimeZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
};

/** The identifiers listed more than once. */
const repeated = (identifiers: readonly string[]) => [
  ...new Set(identifiers.filter((identifier, index) => identifiers.indexOf(identifier) !== index)),
];

/**
 * What can't work in a company's configuration, each in a sentence naming where it is: identifiers that aren't
 * kebab-case or are declared twice, Roles, tax rates, work types and Actions used but never declared, vehicles that can't be kept or share a plate, a payment schedule that
 * doesn't add up to 100%, a count to carry on that is yearly, a numbering style or a payment request format that can't be, unreadable clocks and empty lists, terms missing in a language, a font never given. `[]` when it is sound.
 *
 * @example
 * readPlatformConfigurationProblems(configuration); // ['taskTypes."sewing" names "seamstres", which is not a declared Role']
 */
export function readPlatformConfigurationProblems(configuration: PlatformConfiguration): string[] {
  const problems: string[] = [];
  const { application, company } = configuration;
  for (const name of ["identifier", "parentIdentifier", "rolePrefix"] as const) {
    const value = application[name];
    if (!KEBAB.test(value)) problems.push(`application.${name} "${value}" is not kebab-case`);
  }
  if (!isTimeZone(company.timeZone)) problems.push(`company.timeZone "${company.timeZone}" is not a time zone`);
  if (!/^[A-Z]{3}$/.test(company.currency))
    problems.push(`company.currency "${company.currency}" is not an ISO 4217 code`);
  if (company.locales.length === 0) problems.push("company.locales is empty");
  const taxRates = configuration.taxRates.map((rate) => rate.identifier);
  for (const identifier of repeated(taxRates)) problems.push(`taxRates declares "${identifier}" twice`);
  if (!taxRates.includes(company.defaultTaxRate))
    problems.push(`company.defaultTaxRate "${company.defaultTaxRate}" is not a declared tax rate`);
  const roles = new Set(configuration.roles.map((role) => role.identifier));
  const index = platformIndexRole(configuration).identifier;
  const ban = platformBanRole(configuration);
  for (const identifier of repeated(configuration.roles.map((role) => role.identifier)))
    problems.push(`roles declares "${identifier}" twice`);
  for (const role of configuration.roles) {
    if (role.identifier === ban) problems.push(`roles declares "${ban}", which the account system sets up itself`);
    if (role.identifier === index)
      problems.push(`roles declares "${index}", the Index Role, whose Actions are the platform's own`);
    // The account site's Application has these: a Role's identifier is unique across every Application.
    if (role.identifier === "index" || role.identifier === "ban")
      problems.push(`roles declares "${role.identifier}", which the account site's Application has`);
    for (const [action, ways] of Object.entries(role.actions))
      for (const way of ways ?? [])
        if (!DECLARED_WAYS.has(`${action}:${way}`))
          problems.push(`roles."${role.identifier}" permits "${action}:${way}", which is not a platform Action's way`);
  }
  const named = (where: string, list: readonly string[]) => {
    for (const role of list)
      if (!roles.has(role) && role !== index) problems.push(`${where} names "${role}", which is not a declared Role`);
  };
  named("ownerRoles", configuration.ownerRoles);
  for (const taskType of configuration.taskTypes) named(`taskTypes."${taskType.identifier}"`, taskType.roles);
  for (const account of configuration.previewAccounts ?? [])
    named(`previewAccounts."${account.identifier}"`, account.roles);
  const taskTypes = new Set(configuration.taskTypes.map((taskType) => taskType.identifier));
  const workTypes = configuration.workTypes ?? [];
  for (const identifier of repeated(workTypes.map((workType) => workType.identifier)))
    problems.push(`workTypes declares "${identifier}" twice`);
  for (const workType of workTypes) {
    if (!KEBAB.test(workType.identifier)) problems.push(`workTypes."${workType.identifier}" is not kebab-case`);
    for (const taskType of workType.taskTypes)
      if (!taskTypes.has(taskType))
        problems.push(`workTypes."${workType.identifier}" names "${taskType}", which is not a declared task type`);
  }
  const declaredWorkTypes = new Set(workTypes.map((workType) => workType.identifier));
  const previewStaff = configuration.previewStaff ?? [];
  for (const member of previewStaff) {
    for (const workType of member.workTypes)
      if (!declaredWorkTypes.has(workType))
        problems.push(`previewStaff."${member.email}" names "${workType}", which is not a declared work type`);
    if (member.hourlyCost && member.hourlyCost.currency !== company.currency)
      problems.push(
        `previewStaff."${member.email}" costs in "${member.hourlyCost.currency}", not the company's "${company.currency}"`,
      );
  }
  for (const email of repeated(previewStaff.map((member) => member.email.toLowerCase())))
    problems.push(`previewStaff declares "${email}" twice`);
  for (const identifier of repeated(configuration.warehouses.map((warehouse) => warehouse.identifier)))
    problems.push(`warehouses declares "${identifier}" twice`);
  for (const warehouse of configuration.warehouses)
    for (const code of repeated(warehouse.locations))
      problems.push(`warehouses."${warehouse.identifier}" declares the location "${code}" twice`);
  const plates: string[] = [];
  for (const vehicle of configuration.vehicles ?? [])
    try {
      plates.push(normalizeVehicle(vehicle).plate);
    } catch {
      problems.push(
        `vehicles."${vehicle.plate}" is not a vehicle (a name of 1 to 100 characters, a plate of 2 to 20 letters and digits)`,
      );
    }
  for (const plate of repeated(plates)) problems.push(`vehicles declares the plate "${plate}" twice`);
  for (const kind of ["job", "quotation"] as const) {
    const lastValue = configuration.quotation.continueFrom?.[kind];
    if (lastValue === undefined) continue;
    if (!Number.isSafeInteger(lastValue) || lastValue < 0)
      problems.push(`quotation.continueFrom.${kind} "${lastValue}" is not a whole number of 0 or more`);
    if (configuration.quotation.numbering[kind].yearly)
      problems.push(
        `quotation.continueFrom.${kind} carries on a yearly count (quotation.numbering.${kind}), which starts again each year`,
      );
  }
  const { style, paymentRequest } = configuration.quotation.numbering;
  if (style !== undefined && style !== "name" && style !== "code")
    problems.push(`quotation.numbering.style "${style}" is neither "name" nor "code"`);
  if (
    paymentRequest &&
    (!Number.isSafeInteger(paymentRequest.digits) ||
      paymentRequest.digits < 1 ||
      !/^[A-Za-z0-9/.-]*$/.test(`${paymentRequest.prefix}${paymentRequest.separator ?? "-"}`))
  )
    problems.push(
      'quotation.numbering.paymentRequest writes numbers a payment request can\'t hold (letters, digits, "/", "." and "-", digits from 1)',
    );
  const share = configuration.paymentSchedule.reduce((total, step) => total + step.basisPoints, 0);
  if (share !== 10_000) problems.push(`paymentSchedule adds up to ${share} basis points, not 10000`);
  const clock = (where: string, times: readonly string[]) => {
    for (const time of times)
      if (!TIME_OF_DAY.test(time)) problems.push(`${where} "${time}" is not a time of day (hh:mm)`);
  };
  clock("reminders.quietHours", configuration.reminders.quietHours);
  if (configuration.scheduling.workdays.length === 0) problems.push("scheduling.workdays is empty");
  clock("scheduling.hours", configuration.scheduling.hours);
  const day = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text));
  for (const { from, to } of configuration.scheduling.closures ?? [])
    if (!day(from) || !day(to) || from > to)
      problems.push(
        `scheduling.closures "${from}" to "${to}" is not a range of days (yyyy-mm-dd, the first not after the last)`,
      );
  if (configuration.referral.defaultWays.length === 0) problems.push("referral.defaultWays is empty");
  const { terms, branding } = configuration.documents;
  if (!KEBAB.test(terms.version)) problems.push(`documents.terms.version "${terms.version}" is not kebab-case`);
  for (const locale of company.locales)
    if (!terms.texts[locale]?.length) problems.push(`documents.terms.texts has no terms in "${locale}"`);
  if (branding.fontFamily && !branding.fonts?.some((font) => font.family === branding.fontFamily))
    problems.push(`documents.branding.fontFamily "${branding.fontFamily}" is not one of documents.branding.fonts`);
  return problems;
}

/**
 * Throws, listing every problem at once, when a company's configuration can't work (`readPlatformConfigurationProblems`):
 * `preparePlatform` calls it before it writes anything.
 *
 * @example
 * checkPlatformConfiguration(LUIS_PIRES_DECOR_PLATFORM);
 */
export function checkPlatformConfiguration(configuration: PlatformConfiguration): void {
  const problems = readPlatformConfigurationProblems(configuration);
  if (problems.length > 0)
    throw new Error(
      `The platform's configuration can't be used:\n${problems.map((problem) => `- ${problem}`).join("\n")}`,
    );
}
