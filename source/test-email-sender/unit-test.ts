import { expect, test } from "vitest";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";

test("keeps every checked message and answers it accepted", async () => {
  const { sender, messages } = createTestEmailSender();
  await sender.verify();
  const message = { from: "a@example.com", to: { name: "B", address: "b@example.com" }, subject: "Hi", text: "Hi" };
  expect(await sender.send(message)).toEqual({ messageId: "test-1", accepted: ["b@example.com"], rejected: [] });
  expect(await sender.send({ ...message, to: ["c@example.com"] })).toMatchObject({ accepted: ["c@example.com"] });
  expect(messages).toHaveLength(2);
  await expect(sender.send({ ...message, subject: "" })).rejects.toThrow();
});
