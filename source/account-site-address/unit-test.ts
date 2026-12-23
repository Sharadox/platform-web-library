import { expect, test } from "vitest";
import { accountSiteAddress } from "@sharadox/platform-web-library/account-site-address";

test("the platform's label becomes the account's, on every branch", () => {
  expect(accountSiteAddress("https://platform.example.com")).toBe("https://account.example.com");
  expect(accountSiteAddress("https://development.platform.example.com/en/finance")).toBe(
    "https://development.account.example.com",
  );
  expect(accountSiteAddress("https://fix.development.platform.example.com")).toBe(
    "https://fix.development.account.example.com",
  );
});

test("a local server stays as it is", () => {
  expect(accountSiteAddress("http://localhost:3000/en")).toBe("http://localhost:3000");
});
