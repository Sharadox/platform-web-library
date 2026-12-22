import { expect, test } from "vitest";
import { isLastAttempt, MESSAGE_ATTEMPTS, MessageWait } from "@sharadox/platform-web-library/message-wait";

test("names what it waits for", () => {
  const wait = new MessageWait("invoice-draft");
  expect(wait).toBeInstanceOf(Error);
  expect(wait).toMatchObject({ name: "MessageWait", reason: "invoice-draft", message: "wait: invoice-draft" });
});

test("the last attempt is the one before the delivery stops trying", () => {
  const message = { identifier: "payment-received", audience: "client", subjectId: "p", jobId: null } as const;
  expect(isLastAttempt(message)).toBe(false);
  expect(isLastAttempt({ ...message, attempt: MESSAGE_ATTEMPTS - 2 })).toBe(false);
  expect(isLastAttempt({ ...message, attempt: MESSAGE_ATTEMPTS - 1 })).toBe(true);
});
