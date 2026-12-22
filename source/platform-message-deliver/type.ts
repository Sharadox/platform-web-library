/** What `deliverPlatformMessages` is told. */
export interface PlatformMessageDeliverInput {
  /**
   * Whether to try again the messages whose sending failed before (fewer than `MESSAGE_ATTEMPTS` times): the hourly
   * run's. Without it, only the messages never tried yet: what a change just wrote.
   */
  retry?: boolean;
  /** How many messages at most (50 unless told). */
  limit?: number;
}

/** What one delivery did: the messages sent (or found to need no email), and those whose sending failed. */
export interface PlatformMessageDelivered {
  sent: number;
  failed: number;
}
