import { checkEmailMessage } from "@sharadox/email-web-library/email-message";
import type { TestEmailSender } from "@sharadox/platform-web-library/test-email-sender/type";

/**
 * An email sender for tests: checks each message as a real sender would (`checkEmailMessage`), keeps it, and answers
 * it accepted.
 *
 * @example
 * const { sender, messages } = createTestEmailSender();
 * const server = { ...test.server, email: { sender, from: "communications@web.example.com" } };
 */
export function createTestEmailSender(): TestEmailSender {
  const messages: TestEmailSender["messages"] = [];
  return {
    messages,
    sender: {
      send: async (message) => {
        messages.push(checkEmailMessage(message));
        const to = [message.to].flat().map((address) => (typeof address === "string" ? address : address.address));
        return { messageId: `test-${messages.length}`, accepted: to, rejected: [] };
      },
      verify: async () => {},
    },
  };
}
