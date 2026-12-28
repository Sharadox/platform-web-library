import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";

/** One of a job's visits (`job-appointment-list`): the appointment and the job's tasks it is for. */
export interface JobVisit {
  taskIds: readonly string[];
  appointment: Appointment;
}

export interface VisitEntryOptions {
  /** The company's time zone: times show on its wall clock. */
  timeZone: string;
  /** The job's tasks (`task-list`), to name each visit by its tasks' types; null: each is a Visit. */
  tasks: readonly { id: string; taskTypeId: string }[] | null;
  /** The task types' names by id. */
  taskTypes: Readonly<Record<string, string>>;
  /** Where a visit waiting for the client's choice is chosen (the client's `/<locale>/appointment/<id>`); none: no button. */
  chooseHref?: (appointmentId: string) => string;
}
