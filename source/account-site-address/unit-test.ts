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

test("the application's label (application.<domain>, where the platform lives since 2026-12-25) becomes the account's", () => {
  expect(accountSiteAddress("https://application.luispiresdecor.com")).toBe("https://account.luispiresdecor.com");
  expect(accountSiteAddress("https://development.application.example.com/en/jobs")).toBe(
    "https://development.account.example.com",
  );
  expect(accountSiteAddress("https://fix.development.application.example.com")).toBe(
    "https://fix.development.account.example.com",
  );
});

test("a local server stays as it is", () => {
  expect(accountSiteAddress("http://localhost:3000/en")).toBe("http://localhost:3000");
});
