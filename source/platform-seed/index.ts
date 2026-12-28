import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createReferralCode } from "@sharadox/referral-web-library/referral-code-create";
import { createJob } from "@sharadox/work-web-library/job-create";
import { seedPreviewStaff } from "@sharadox/platform-web-library/preview-staff-seed";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The seed client's email: the preview test account `administration+client@sharadox.com` links to it on sign-in. */
export const PLATFORM_SEED_CLIENT_EMAIL = "administration+client@sharadox.com";

/** The seed referrer's email (the preview test account `administration+referrer@sharadox.com`). */
export const PLATFORM_SEED_REFERRER_EMAIL = "administration+referrer@sharadox.com";

/**
 * Seeds a development database with a little to look at and test with, once (it does nothing when the seed client is
 * there): two clients (Ana Silva, whose email is the client test account's, and a company), a referrer with the code
 * `RUICOSTA` (the referrer test account's email), and a draft job for Ana. Answers whether it seeded. Every time, seeded
 * or not, it makes the preview staff whose accounts are there and have none yet (`seedPreviewStaff`). Only
 * `preparePlatform` off production and `resetPlatform` call it.
 *
 * @example
 * await seedPlatform(server); // true the first time, then false
 */
export function seedPlatform(server: PlatformServer): Promise<boolean> {
  return inTransaction(server.database, async (database) => {
    await seedPreviewStaff({ ...server, database });
    const seeded = await database
      .selectFrom("party_email")
      .select("id")
      .where("address", "=", PLATFORM_SEED_CLIENT_EMAIL)
      .executeTakeFirst();
    if (seeded) return false;
    const options = createPlatformOptions({ ...server, database });
    const [locale] = server.configuration.company.locales;
    const ana = await createParty(database, {
      name: "Ana Silva",
      kind: "person",
      roles: ["client"],
      emails: [PLATFORM_SEED_CLIENT_EMAIL],
      addresses: [{ line1: "Rua das Flores 12", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" }],
      language: locale,
    });
    await createParty(database, {
      name: "Casa do Exemplo, Lda.",
      kind: "company",
      roles: ["client"],
      language: locale,
    });
    const rui = await createParty(database, {
      name: "Rui Costa",
      kind: "person",
      roles: ["referrer"],
      emails: [PLATFORM_SEED_REFERRER_EMAIL],
      language: locale,
    });
    await createReferralCode(database, { referrerPartyId: rui, code: "RUICOSTA" }, options.referral);
    await createJob(database, { clientPartyId: ana, title: "Living Room Curtains" }, options.work);
    return true;
  });
}
