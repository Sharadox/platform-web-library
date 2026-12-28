/** How far a job has come, as the flow reads it from the work and the payments. */
export interface JobProgress {
  /** An accepted quotation. */
  accepted: boolean;
  canceled: boolean;
  /** Every active item done (each of its tasks finished or canceled, one finished at least), one item at least. */
  ready: boolean;
  /** `job_delivered`. */
  delivered: boolean;
  closed: boolean;
  /** Every request of the job not canceled is paid, and there is one at least. */
  paid: boolean;
}
