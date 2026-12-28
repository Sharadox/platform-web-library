import type { WorkConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";

/**
 * For tests and fixtures: a workshop's work configuration as `configuration-read` answers it (upholstery, sewing and
 * carpentry; a sofa, curtains and cushions, made-to-measure and priced by hand), with Luis Pires Decor-like words.
 *
 * @example
 * const screen = createFixtureScreen({ results: { "configuration-read": testWorkConfiguration() }, words: CONFIGURATION_FIXTURE_WORDS });
 */
export function testWorkConfiguration(): WorkConfiguration {
  return {
    taxRates: [
      { identifier: "standard-23", basisPoints: 2300 },
      { identifier: "reduced-6", basisPoints: 600 },
    ],
    defaultTaxRate: "standard-23",
    taskTypes: [
      { identifier: "measuring", roles: ["manager"], durationMinutes: 60, visit: true, beforeAcceptance: true },
      { identifier: "upholstery", roles: ["upholsterer"], durationMinutes: 480, labor: true },
      { identifier: "sewing", roles: ["sewist", "upholsterer"], durationMinutes: 240, labor: true },
      { identifier: "carpentry", roles: ["carpenter"], durationMinutes: 300, labor: true },
      {
        identifier: "installation",
        roles: ["upholsterer", "carpenter"],
        durationMinutes: 180,
        visit: true,
        labor: true,
        gate: "delivery",
      },
    ],
    itemTypes: [
      {
        identifier: "three-seat-sofa-reupholstery",
        basePrice: { amount: 85_000, currency: "EUR" },
        unit: "unit",
        withdrawal: "excluded-personalized",
        tasks: [
          { key: "carpentry", taskType: "carpentry" },
          { key: "sewing", taskType: "sewing" },
          { key: "upholstery", taskType: "upholstery", after: ["carpentry", "sewing"] },
        ],
      },
      {
        identifier: "curtain",
        basePrice: { amount: 4_500, currency: "EUR" },
        unit: "meter",
        withdrawal: "excluded-personalized",
        tasks: [{ key: "sewing", taskType: "sewing" }],
      },
      { identifier: "repair", unit: "unit", withdrawal: "service", tasks: [] },
    ],
    jobTasks: [{ key: "installation", taskType: "installation", after: "items-done", optional: true }],
  };
}

/** The fixture configuration's words, as a company's configuration gives them (English). */
export const CONFIGURATION_FIXTURE_WORDS: Readonly<Record<string, string>> = {
  "platform.tax_rate.standard-23": "Standard",
  "platform.tax_rate.reduced-6": "Reduced",
  "platform.task_type.measuring": "Measuring Visit",
  "platform.task_type.upholstery": "Upholstery",
  "platform.task_type.sewing": "Sewing",
  "platform.task_type.carpentry": "Carpentry",
  "platform.task_type.installation": "Installation at the Client's Home",
  "platform.item_type.three-seat-sofa-reupholstery": "Three-Seat Sofa Reupholstery With New Foam and Piping",
  "platform.item_type.curtain": "Curtain",
  "platform.item_type.repair": "Repair",
  "platform.role.manager": "Manager",
  "platform.role.upholsterer": "Upholsterer",
  "platform.role.sewist": "Sewist",
  "platform.role.carpenter": "Carpenter",
  "platform.warehouse.workshop": "Workshop",
  "platform.warehouse.showroom": "Showroom and Office",
  "platform.team.fitters": "Fitters",
  "platform.work_type.carpentry": "Carpentry",
  "platform.work_type.sewing": "Sewing",
  "platform.work_type.upholstery": "Upholstery",
};
