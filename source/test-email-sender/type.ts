import type { EmailSender } from "@sharadox/email-web-library/email-sender/type";
import type { EmailMessage } from "@sharadox/email-web-library/email-message/type";

/** A sender that keeps what it is given, for tests. */
export interface TestEmailSender {
  sender: EmailSender;
  messages: EmailMessage[];
}
