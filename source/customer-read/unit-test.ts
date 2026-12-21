import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { readCustomer } from "@sharadox/platform-web-library/customer-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

const street = { line1: "Rua A 1", postalCode: "8135-000", locality: "Almancil", countryCode: "PT" };

test("a customer carries its tax number, main email and billing address", async () => {
  const partyId = await createParty(platform.database, {
    name: "Hotel Mar",
    kind: "company",
    taxNumber: { countryCode: "PT", value: "501964843" },
    emails: ["finance@hotel.example"],
    addresses: [street, { ...street, line1: "Avenida B 2", line2: "Loja 3", billing: true }],
  });
  expect(await readCustomer(platform.database, partyId)).toEqual({
    code: partyId,
    name: "Hotel Mar",
    taxNumber: { countryCode: "PT", value: "501964843" },
    email: "finance@hotel.example",
    address: { ...street, line1: "Avenida B 2", line2: "Loja 3" },
  });
});

test("without a billing address it takes the first; without anything, only its name", async () => {
  const withAddress = await createParty(platform.database, { name: "Rui", kind: "person", addresses: [street] });
  expect((await readCustomer(platform.database, withAddress)).address).toEqual(street);
  const bare = await createParty(platform.database, { name: "Eva", kind: "person" });
  expect(await readCustomer(platform.database, bare)).toEqual({ code: bare, name: "Eva" });
});

test("throws for a customer that isn't a party", async () => {
  await expect(readCustomer(platform.database, "0190a4c2-7b1e-7000-8000-000000000000")).rejects.toThrow("not a party");
});
