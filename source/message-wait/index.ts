import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";

/** How many times a message is tried before the hourly run stops trying it (each failure is kept). */
export const MESSAGE_ATTEMPTS = 5;

/**
 * Whether this is a message's last attempt (`MESSAGE_ATTEMPTS` less one failed or waited before): a reader sends
 * without what it would wait for.
 *
 * @example
 * isLastAttempt({ ...message, attempt: 4 }); // true
 */
export const isLastAttempt = (message: PlatformMessage): boolean => (message.attempt ?? 0) >= MESSAGE_ATTEMPTS - 1;

/**
 * Thrown by an email's reader when what it attaches isn't ready yet (an invoice-receipt still being issued, a PDF the
 * provider is still making): the delivery keeps the attempt as a failure, with `wait: <reason>`, and the hourly run
 * tries again; on its last attempt (`isLastAttempt`) the reader sends without it instead.
 *
 * @example
 * if (invoice.origin === "draft" && !isLastAttempt(message)) throw new MessageWait("invoice-draft");
 */
export class MessageWait extends Error {
  /** What it waits for (`invoice-draft`, `pdf-pending`). */
  readonly reason: string;

  constructor(reason: string) {
    super(`wait: ${reason}`);
    this.name = "MessageWait";
    this.reason = reason;
  }
}
