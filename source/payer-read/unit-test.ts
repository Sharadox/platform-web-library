import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readPayer } from "@sharadox/platform-web-library/payer-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("a party with a tax number pays as a business, with its name and main email", async () => {
  const partyId = await createParty(platform.database, {
    name: "Hotel Mar",
    kind: "company",
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["finance@hotel.example", "other@hotel.example"],
  });
  expect(await readPayer(platform.database, partyId)).toEqual({
    partyId,
    kind: "business",
    name: "Hotel Mar",
    email: "finance@hotel.example",
  });
});

test("a person without a tax number or an email pays as a consumer", async () => {
  const partyId = await createParty(platform.database, { name: "Ana Silva", kind: "person" });
  expect(await readPayer(platform.database, partyId)).toEqual({ partyId, kind: "consumer", name: "Ana Silva" });
});

test("throws for a payer that isn't a party", async () => {
  await expect(readPayer(platform.database, "0190a4c2-7b1e-7000-8000-000000000000")).rejects.toThrow("not a party");
});
