import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";

/**
 * The platform's `send` (P1's `PlatformMessageSend` seam): writes the message to the outbox (`message`, its audience
 * and its job) in the change's own transaction (a transaction of its own when it is given none), and sends nothing yet. A change rolled back leaves no message; one that
 * commits is sent after, once, by `deliverPlatformMessages` (right after the change, then by the hourly run until it
 * goes), so a failed email never undoes the change.
 *
 * @example
 * const registry = createPlatformRegistry(server, { send: createPlatformMessageSend() });
 */
export function createPlatformMessageSend(): PlatformMessageSend {
  return ({ identifier, audience, subjectId, jobId }, database) =>
    inTransaction(database, async (transaction) => {
      const { id } = await transaction
        .insertInto("message")
        .values({ identifier, subject_id: subjectId })
        .returning("id")
        .executeTakeFirstOrThrow();
      await transaction.insertInto(`message_${audience}`).values({ message_id: id }).execute();
      if (jobId) await transaction.insertInto("message_job").values({ message_id: id, job_id: jobId }).execute();
    });
}
