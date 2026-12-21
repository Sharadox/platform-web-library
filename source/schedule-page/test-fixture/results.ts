import { ABSENCES, APPOINTMENTS, STAFF, TEAMS, VEHICLES, VISIT_TASKS } from "../../test-fixture/schedule-fixture";

/** What the Schedule page reads, as Luis Pires Decor's team would answer in January 2027. */
export const SCHEDULE_RESULTS = {
  "appointment-list": { items: APPOINTMENTS, nextCursor: null },
  "task-visit-list": { items: VISIT_TASKS, nextCursor: null },
  "team-list": { items: TEAMS, nextCursor: null },
  "staff-list": { items: STAFF, nextCursor: null },
  "vehicle-list": { items: VEHICLES, nextCursor: null },
  "absence-list": { items: ABSENCES, nextCursor: null },
};
