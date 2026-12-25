import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import { SCHEDULE_WORDS } from "@sharadox/schedule-web-library/schedule-words";
import type { AreaSection } from "@sharadox/platform-web-library/stock-area-words/type";

/**
 * The Schedule area's own words (the schedule library's screens bring theirs), in English and European Portuguese,
 * Title Case for labels with Portuguese small words in lowercase.
 */
export const SCHEDULE_AREA_WORDS = {
  section: {
    calendar: { en: "Calendar", pt: "Calendário" },
    "to-schedule": { en: "To Schedule", pt: "Por Agendar" },
    team: { en: "Teams", pt: "Equipas" },
    vehicle: { en: "Vehicles", pt: "Viaturas" },
    absence: { en: "Absences", pt: "Ausências" },
  },
  description: {
    calendar: {
      en: "Collections, deliveries, installations and measuring visits, by day, week or month.",
      pt: "Recolhas, entregas, instalações e medições, por dia, semana ou mês.",
    },
    team: SCHEDULE_WORDS.team.teamsText,
    vehicle: SCHEDULE_WORDS.vehicle.vehiclesText,
    absence: SCHEDULE_WORDS.absence.absencesText,
    "to-schedule": {
      en: "Visits ready soon without a confirmed time: offer slots for the client to pick, or set the time.",
      pt: "Visitas prontas em breve sem hora confirmada: ofereça horários para o cliente escolher, ou marque a hora.",
    },
  },
  calendar: {
    visit: { en: "Visit", pt: "Visita" },
    choose: {
      en: "Choose a visit on the calendar to see it here.",
      pt: "Escolha uma visita no calendário para a ver aqui.",
    },
  },
  toSchedule: {
    client: { en: "Client", pt: "Cliente" },
    readyOn: { en: "Ready On", pt: "Pronta a" },
    noVisit: { en: "No Visit Yet", pt: "Ainda Sem Visita" },
    nothing: { en: "Nothing to Schedule", pt: "Nada por Agendar" },
    nothingText: {
      en: "Visits that will be ready soon show here until their time is confirmed.",
      pt: "As visitas que estarão prontas em breve aparecem aqui até a hora estar confirmada.",
    },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/**
 * The Schedule page's sections in its side menu's order (`platformAreas({ sections: { schedule: … } })`).
 *
 * @example
 * platformAreas({ locale, allowed, sections: { schedule: SCHEDULE_SECTIONS.map(({ key, label }) => ({ key, label: label[locale] })) } });
 */
export const SCHEDULE_SECTIONS: readonly AreaSection[] = (
  ["calendar", "to-schedule", "team", "vehicle", "absence"] as const
).map((key) => ({ key, label: SCHEDULE_AREA_WORDS.section[key], text: SCHEDULE_AREA_WORDS.description[key] }));
