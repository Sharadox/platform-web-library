"use client";
import { Suspense, use, useMemo } from "react";
import { AppointmentCard as ScheduleAppointmentCard } from "@sharadox/schedule-web-library/appointment-card";
import { SlotPicker } from "@sharadox/schedule-web-library/slot-picker";
import { appointmentHandlers } from "@sharadox/platform-web-library/appointment-handler";
import { SCHEDULE_WORDS } from "@sharadox/schedule-web-library/schedule-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { AppointmentCardProperties } from "@sharadox/platform-web-library/appointment-card/type";

type StaffProperties = Omit<AppointmentCardProperties, "mode" | "mayWrite"> & { mayWrite: boolean };

/** The staff's card, with the buttons only for an account that may change the visit. */
function StaffCard({ perform, appointmentId, mayWrite, ...card }: StaffProperties) {
  const handlers = useMemo(
    () => appointmentHandlers(perform, appointmentId, card.appointment, card.locale),
    [perform, appointmentId, card.appointment, card.locale],
  );
  if (!mayWrite) return <ScheduleAppointmentCard {...card} />;
  const { suggestSlots, ...actions } = handlers;
  return (
    <ScheduleAppointmentCard
      {...card}
      {...actions}
      suggestSlots={() => suggestSlots(card.durationMinutes, card.slotsOffered)}
    />
  );
}

/** The staff's card once it is known whether the account may change it. */
function AllowedStaffCard({ mayWrite, ...properties }: Omit<AppointmentCardProperties, "mode">) {
  return <StaffCard {...properties} mayWrite={mayWrite instanceof Promise ? use(mayWrite) : Boolean(mayWrite)} />;
}

/**
 * One appointment (a collection, a delivery, an installation, a measuring visit), shared by the staff's schedule and
 * the client's pages. `staff`: schedule-web-library's card with its state, time, address, teams, people and vehicles,
 * and, for an account that may (`appointment:write`), Confirm, Mark Done, Offer Slots (filled with the free slots for
 * what it books: the client picks), Set Time and Cancel Visit, each through its operation. `client`: the times
 * offered, one picked and confirmed (`appointment-slot-choose`, with its notification, a refusal in words), or the
 * visit's state and time.
 *
 * @example
 * <AppointmentCard mode="staff" locale="en" timeZone="Europe/Lisbon" appointmentId={id} appointment={read} title="Curtain Installation · Job 1024" durationMinutes={120} slotsOffered={3} mayWrite={may} perform={perform} />
 * <AppointmentCard mode="client" locale="pt" timeZone="Europe/Lisbon" appointmentId={id} appointment={read} title="Instalação de Cortinados" durationMinutes={120} slotsOffered={3} perform={perform} />
 */
export function AppointmentCard({ mode, ...properties }: AppointmentCardProperties) {
  if (mode === "client") {
    const { locale, timeZone, appointment, title, perform, appointmentId } = properties;
    return (
      <SlotPicker
        locale={locale}
        timeZone={timeZone}
        appointment={appointment}
        title={title}
        onChoose={(slotId) =>
          explainScreenAnswer(
            perform("appointment-slot-choose", { appointmentId, slotId }),
            locale,
            SCHEDULE_WORDS.refusal,
          )
        }
      />
    );
  }
  return (
    <Suspense fallback={<StaffCard {...properties} mayWrite={false} />}>
      <AllowedStaffCard {...properties} />
    </Suspense>
  );
}
