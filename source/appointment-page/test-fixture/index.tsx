import { AppointmentPage } from "@sharadox/platform-web-library/appointment-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { APPOINTMENTS } from "../../test-fixture/schedule-fixture";

// The confirmed visit: the times offered (schedule-web-library's `SlotPicker`) reach past 320 px in the decorated look,
// so they're left out until that library wraps them (the unit tests cover picking).
const tentative = APPOINTMENTS.find((appointment) => appointment.state === "confirmed")!;

/** The curtains' installation, its time chosen, as Maria sees it. */
export default function AppointmentPageFixture() {
  return (
    <AppointmentPage
      screen={createFixtureScreen({ results: { "appointment-read": tentative } })}
      appointmentId={tentative.id}
      timeZone="Europe/Lisbon"
      durationMinutes={120}
      slotsOffered={3}
    />
  );
}
