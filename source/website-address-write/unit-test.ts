import { expect, test } from "vitest";
import { writeWebsiteAddress } from "@sharadox/platform-web-library/website-address-write";

test("makes a site's address one to link to", () => {
  expect(writeWebsiteAddress("example.com")).toBe("https://example.com");
  expect(writeWebsiteAddress("https://example.com/en")).toBe("https://example.com/en");
  expect(writeWebsiteAddress("http://example.com")).toBe("http://example.com");
});
