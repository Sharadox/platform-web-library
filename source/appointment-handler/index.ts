import type { Appointment, TimeSpan } from "@sharadox/schedule-web-library/schedule/type";
import { SCHEDULE_WORDS } from "@sharadox/schedule-web-library/schedule-words";
import { resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { AppointmentHandlers } from "@sharadox/platform-web-library/appointment-handler/type";

/** A time as the answer carries it (a `Date`, or its ISO text once sent as JSON). */
type TimeValue = Date | string;

/**
 * The buttons of an appointment's card bound to the platform's operations: Confirm (`appointment-confirm`), Mark
 * Done (`appointment-finish`), Cancel Visit (`appointment-cancel`), Offer Slots (`appointment-slot-offer`, filled
 * from `appointment-slot-suggest` for the teams, people and vehicles it books), and Set Time (`appointment-update`);
 * a refusal the schedule's words don't know comes already in words in `locale` (`explainScreenAnswer`).
 *
 * @example
 * const handlers = appointmentHandlers(perform, appointmentId, appointment, "en");
 * <AppointmentCard … onConfirm={handlers.onConfirm} />
 */
export function appointmentHandlers(
  perform: PlatformPerform,
  appointmentId: string,
  appointment: Promise<Appointment> | Appointment,
  locale: PlatformLocale,
): AppointmentHandlers {
  const run = (name: string, input: object = {}) =>
    explainScreenAnswer(perform(name, { appointmentId, ...input }), locale, SCHEDULE_WORDS.refusal);
  return {
    onConfirm: () => run("appointment-confirm"),
    onFinish: () => run("appointment-finish"),
    onCancel: (reason) => run("appointment-cancel", { reason }),
    onOfferSlots: (slots, outsideWorkingHours) => run("appointment-slot-offer", { slots, outsideWorkingHours }),
    onSetTime: (span, outsideWorkingHours) => run("appointment-update", { ...span, outsideWorkingHours }),
    suggestSlots: async (durationMinutes, count) => {
      const { teamIds, accountIds, vehicleIds } = await appointment;
      const answer = await perform("appointment-slot-suggest", {
        teamIds,
        accountIds,
        vehicleIds,
        durationMinutes,
        count,
        exceptAppointmentId: appointmentId,
      });
      const slots = resultOf<{ slots: { startsAt: TimeValue; endsAt: TimeValue }[] }>(answer)?.slots ?? [];
      return slots.map(({ startsAt, endsAt }): TimeSpan => ({
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
      }));
    },
  };
}
