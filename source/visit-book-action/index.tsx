"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { AppointmentTimeForm } from "@sharadox/schedule-web-library/appointment-time-form";
import { SlotOfferForm } from "@sharadox/schedule-web-library/slot-offer-form";
import { SCHEDULE_WORDS, say } from "@sharadox/schedule-web-library/schedule-words";
import { resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import styles from "./index.module.scss";
import type { TimeSpan } from "@sharadox/schedule-web-library/schedule/type";
import type { VisitBookActionProperties } from "@sharadox/platform-web-library/visit-book-action/type";

/**
 * Offer Slots and Set Time for a visit task with no appointment yet, each in a dialog with schedule-web-library's
 * form: Offer Slots fills the times with the next free slots (`appointment-slot-suggest`) and books a tentative visit
 * for the client to choose from; Set Time books it at one time to confirm. Both through `task-appointment-create`
 * (at the job's address), each with its notification (the refusal in words), then the page's data read again in
 * place.
 *
 * @example
 * <VisitBookAction locale="en" timeZone="Europe/Lisbon" taskId={task.taskId} durationMinutes={120} slotsOffered={3} perform={perform} />
 */
export function VisitBookAction({
  locale,
  timeZone,
  taskId,
  durationMinutes,
  slotsOffered,
  perform,
}: VisitBookActionProperties) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"offer" | "time" | null>(null);
  const [suggested, setSuggested] = useState<Promise<TimeSpan[]>>(() => Promise.resolve([]));
  const close = () => setDialog(null);
  const book = async (input: object) => {
    const answer = await explainScreenAnswer(
      perform("task-appointment-create", { taskId, ...input }),
      locale,
      SCHEDULE_WORDS.refusal,
    );
    if (answer === null) router.refresh();
    return answer;
  };
  const offer = () => {
    setSuggested(
      perform("appointment-slot-suggest", { durationMinutes, count: slotsOffered }).then(
        (answer) =>
          (resultOf<{ slots: { startsAt: Date | string; endsAt: Date | string }[] }>(answer)?.slots ?? []).map(
            ({ startsAt, endsAt }) => ({ startsAt: new Date(startsAt), endsAt: new Date(endsAt) }),
          ),
        () => [],
      ),
    );
    setDialog("offer");
  };
  return (
    <div className={styles.buttons}>
      <Button look="secondary" onClick={offer}>
        {say(SCHEDULE_WORDS.appointment.offerSlots, locale)}
      </Button>
      <Button look="secondary" onClick={() => setDialog("time")}>
        {say(SCHEDULE_WORDS.appointment.setTime, locale)}
      </Button>
      <Dialog
        open={dialog === "offer"}
        onClose={close}
        title={say(SCHEDULE_WORDS.appointment.offerSlots, locale)}
        closeLabel={say(SCHEDULE_WORDS.common.close, locale)}
      >
        {dialog === "offer" && (
          <SlotOfferForm
            locale={locale}
            timeZone={timeZone}
            suggested={suggested}
            count={slotsOffered}
            durationMinutes={durationMinutes}
            onOffer={(slots, outsideWorkingHours) => book({ slots, outsideWorkingHours })}
            onClose={close}
          />
        )}
      </Dialog>
      <Dialog
        open={dialog === "time"}
        onClose={close}
        title={say(SCHEDULE_WORDS.appointment.setTime, locale)}
        closeLabel={say(SCHEDULE_WORDS.common.close, locale)}
      >
        {dialog === "time" && (
          <AppointmentTimeForm
            locale={locale}
            timeZone={timeZone}
            durationMinutes={durationMinutes}
            onSave={(span, outsideWorkingHours) => book({ ...span, outsideWorkingHours })}
            onClose={close}
          />
        )}
      </Dialog>
    </div>
  );
}
