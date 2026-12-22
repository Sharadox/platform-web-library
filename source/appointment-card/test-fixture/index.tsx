import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import { AppointmentCard } from "@sharadox/platform-web-library/appointment-card";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";

const at = (day: number, hour: number) => new Date(Date.UTC(2027, 0, day, hour));
const visit = (id: string, state: Appointment["state"], slots: number): Appointment => ({
  id,
  state,
  startsAt: at(12, 9),
  endsAt: at(12, 11),
  addressId: "address",
  teamIds: ["fitters"],
  accountIds: ["luis"],
  vehicleIds: ["transit"],
  slots: Array.from({ length: slots }, (_, index) => ({
    id: `${id}-slot-${index}`,
    startsAt: at(13 + index, 9),
    endsAt: at(13 + index, 11),
    chosen: false,
  })),
  canceledReason: null,
  createdAt: at(2, 9),
  confirmedAt: null,
  doneAt: null,
  canceledAt: null,
  sequence: 1,
});

const NAMES = {
  teams: { fitters: "Fitters and Upholsterers" },
  people: { luis: "Luís Pires" },
  vehicles: { transit: "Ford Transit · 02-TU-81" },
};
const { perform } = createFixtureScreen();
const SHARED = { locale: "en", timeZone: "Europe/Lisbon", durationMinutes: 120, slotsOffered: 3, perform } as const;

/**
 * A planned installation the manager may change, a collection waiting for the client's choice seen by someone who
 * may not change it, and the same collection as the client sees it (schedule-web-library's `SlotPicker`).
 */
export default function AppointmentCardFixture() {
  return (
    <>
      <AppointmentCard
        {...SHARED}
        mode="staff"
        appointmentId="planned"
        appointment={visit("planned", "planned", 0)}
        title="Curtain and Blackout Lining Installation in the Living Room · Job 2027-0012"
        address="Rua da Igreja 14, 8135-157 Almancil"
        names={NAMES}
        mayWrite
      />
      <AppointmentCard
        {...SHARED}
        mode="staff"
        appointmentId="tentative"
        appointment={visit("tentative", "tentative", 3)}
        title="Armchair Collection · Job 2027-0015"
        names={NAMES}
        mayWrite={false}
      />
      <AppointmentCard
        {...SHARED}
        mode="client"
        appointmentId="choice"
        appointment={visit("choice", "tentative", 3)}
        title="Armchair Collection · Job 2027-0015"
      />
    </>
  );
}
