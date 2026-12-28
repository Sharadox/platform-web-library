import { AppointmentPage } from "@sharadox/platform-web-library/appointment-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { APPOINTMENTS } from "../../test-fixture/schedule-fixture";

// The visit waiting for the client's choice: the times offered (schedule-web-library's `SlotPicker`).
const tentative = APPOINTMENTS.find((appointment) => appointment.state === "tentative")!;

/** A visit waiting for Maria's choice among the times offered, as she sees it. */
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
