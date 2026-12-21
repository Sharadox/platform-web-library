import type { Absence, Appointment, Team, Vehicle } from "@sharadox/schedule-web-library/schedule/type";
import type { StaffName } from "@sharadox/platform-web-library/schedule-resource/type";
import type { VisitTask } from "@sharadox/platform-web-library/to-schedule-list/type";

const id = (number: number) => `0193b6f2-0000-7000-8000-${String(number).padStart(12, "0")}`;
const at = (day: number, hour: number) => new Date(Date.UTC(2027, 0, day, hour));

export const ACCOUNT = { luis: id(201), vera: id(202), nilson: id(203), gelson: id(204), graca: id(205) };

/** Luis Pires Decor's staff, as the owner named them. */
export const STAFF: StaffName[] = [
  { id: id(301), name: "Luís Pires", accountId: ACCOUNT.luis },
  { id: id(302), name: "Vera Santos", accountId: ACCOUNT.vera },
  { id: id(303), name: "Nilson Tavares", accountId: ACCOUNT.nilson },
  { id: id(304), name: "Gelson Tavares", accountId: ACCOUNT.gelson },
  { id: id(305), name: "Graça Magalhães", accountId: ACCOUNT.graca },
];
export const TEAMS: Team[] = [
  { id: id(401), identifier: "installation", memberIds: [ACCOUNT.luis, ACCOUNT.nilson] },
  { id: id(402), identifier: "measuring", memberIds: [ACCOUNT.vera] },
];
/** The company's two vans. */
export const VEHICLES: Vehicle[] = [
  { id: id(501), name: "Ford Transit 340 L2H2 2.0 170 cv", plate: "02-TU-81", retired: false },
  { id: id(502), name: "Ford Ranger", plate: "24-ZH-24", retired: false },
];
export const SCHEDULE_WORDS_FIXTURE = {
  "platform.team.installation": "Installation",
  "platform.team.measuring": "Measuring and Design",
};

const appointment = (
  number: number,
  state: Appointment["state"],
  day: number,
  hour: number,
  hours: number,
  books: Partial<Pick<Appointment, "teamIds" | "accountIds" | "vehicleIds">>,
): Appointment => ({
  id: id(number),
  state,
  startsAt: at(day, hour),
  endsAt: at(day, hour + hours),
  addressId: id(900),
  teamIds: [],
  accountIds: [],
  vehicleIds: [],
  ...books,
  slots:
    state === "tentative"
      ? [1, 2, 3].map((offset) => ({
          id: id(number * 10 + offset),
          startsAt: at(day + offset, 9),
          endsAt: at(day + offset, 9 + hours),
          chosen: false,
        }))
      : [],
  canceledReason: null,
  createdAt: at(4, 9),
  confirmedAt: state === "confirmed" ? at(5, 9) : null,
  doneAt: null,
  canceledAt: null,
  sequence: 1,
});

export const APPOINTMENTS: Appointment[] = [
  appointment(601, "confirmed", 12, 9, 3, { teamIds: [TEAMS[0]!.id], vehicleIds: [VEHICLES[0]!.id] }),
  appointment(602, "planned", 14, 14, 1, { teamIds: [TEAMS[1]!.id], vehicleIds: [VEHICLES[1]!.id] }),
  appointment(603, "tentative", 18, 9, 2, { accountIds: [ACCOUNT.gelson], vehicleIds: [VEHICLES[0]!.id] }),
];
export const ABSENCES: Absence[] = [
  { id: id(701), accountId: ACCOUNT.graca, startsOn: "2027-01-25", endsOn: "2027-01-29" },
];

export const VISIT_TASKS: VisitTask[] = [
  {
    taskId: id(801),
    title: "Curtain and Blackout Lining Installation in the Living Room and Both Bedrooms · Job 2027-0012",
    clientName: "Maria João Albuquerque de Vasconcelos",
    readyOn: "2027-01-14",
    appointmentId: APPOINTMENTS[1]!.id,
    appointment: APPOINTMENTS[1]!,
  },
  {
    taskId: id(802),
    title: "Armchair Collection · Job 2027-0015",
    clientName: "Hotel Quinta do Lago",
    readyOn: "2027-01-18",
    appointmentId: APPOINTMENTS[2]!.id,
    appointment: APPOINTMENTS[2]!,
  },
  {
    taskId: id(803),
    title: "Sofa Delivery · Job 2027-0009",
    clientName: "Rui Costa",
    readyOn: null,
    appointmentId: null,
    appointment: null,
  },
];
