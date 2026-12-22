import type { Kysely } from "kysely";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessageIdentifier } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformReminderSend } from "@sharadox/platform-web-library/platform-reminder-rule/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The reminder rules' `send` (`runPlatformHourly`'s): a due reminder is the client email of the same identifier
 * (`quotation-follow-up`, `quotation-expiring`, `payment-reminder`, `approval-reminder`, `appointment-reminder`,
 * `review-request`) about its subject, written and sent by `createPlatformMessageSend`.
 *
 * @example
 * await runPlatformHourly(server, { send: createPlatformReminderSend(server) });
 */
export function createPlatformReminderSend(server: PlatformServer): PlatformReminderSend {
  const send = createPlatformMessageSend(server);
  return (reminder, transaction) =>
    send(
      {
        identifier: reminder.identifier as PlatformMessageIdentifier,
        audience: "client",
        subjectId: reminder.subjectId,
        jobId: null,
      },
      transaction as unknown as Kysely<PlatformDatabase>,
    );
}
