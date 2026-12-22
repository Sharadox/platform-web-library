import { expect, test } from "vitest";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";

const refused = (reason: string) => Promise.reject(Object.assign(new Error(reason), { reason }));

test("a read that comes in is open", async () => {
  expect(await readWorkAccess(Promise.resolve({}))).toBe("open");
});

test("no session asks to sign in; another's thing is not yours; a missing thing says so", async () => {
  expect(await readWorkAccess(refused("access"))).toBe("sign-in");
  for (const reason of ["scope", "action", "authorization", "prohibition"])
    expect(await readWorkAccess(refused(reason))).toBe("not-yours");
  for (const reason of ["quotation-missing", "approval-missing", "payment-request-missing", "appointment-missing"])
    expect(await readWorkAccess(refused(reason))).toBe("missing");
});

test("any other failure stays a failure, for the section to say", async () => {
  await expect(readWorkAccess(refused("rate-limit"))).rejects.toThrow("rate-limit");
  await expect(readWorkAccess(Promise.reject(new Error("down")))).rejects.toThrow("down");
});
