import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { TimeSpan } from "@sharadox/schedule-web-library/schedule/type";

/** What an appointment card's buttons do, each through its operation. */
export interface AppointmentHandlers {
  onConfirm: () => Promise<ScreenAnswer>;
  onFinish: () => Promise<ScreenAnswer>;
  onCancel: (reason: string) => Promise<ScreenAnswer>;
  onOfferSlots: (slots: TimeSpan[], outsideWorkingHours: boolean) => Promise<ScreenAnswer>;
  onSetTime: (span: TimeSpan, outsideWorkingHours: boolean) => Promise<ScreenAnswer>;
  /** The free slots for what the visit books (none when refused). */
  suggestSlots: (durationMinutes: number, count: number) => Promise<TimeSpan[]>;
}
