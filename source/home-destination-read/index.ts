import { sql } from "kysely";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import { readParty } from "@sharadox/party-web-library/party-read";
import { readCallerParties } from "@sharadox/platform-web-library/caller-party-read";
import { firstPlatformArea } from "@sharadox/platform-web-library/platform-area";
import { readPlatformAreaKeys } from "@sharadox/platform-web-library/platform-area-read";
import { readPlatformWays } from "@sharadox/platform-web-library/platform-way-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readVerifiedEmails } from "@sharadox/account-web-library/verified-email-read";
import type { HomeDestinationOptions } from "@sharadox/platform-web-library/home-destination-read/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** Whether Parties are referrers and none is a client. */
async function referrersOnly(server: PlatformServer, partyIds: readonly string[]): Promise<boolean> {
  const parties = await Promise.all(partyIds.map((partyId) => readParty(server.database, partyId)));
  // The Parties exist: read through the Account's own link, or just found by their Email.
  const roles = new Set(parties.flatMap((party) => party!.roles));
  return roles.has("referrer") && !roles.has("client");
}

/**
 * The Party an account not linked yet is about to be linked to: the one Party without an Account that has one of its
 * verified Emails (as `linkAccountParty` will link it after the first area's answer); none when none or several do.
 */
async function partyToLink(server: PlatformServer, accountId: string): Promise<string[]> {
  const emails = await onAccountPath(server.database, (database) =>
    readVerifiedEmails(database, server.account.keyring, accountId),
  );
  const matches = await server.database
    .selectFrom("party_email")
    .select("party_email.party_id")
    .distinct()
    // `= any` of an array: an account without a verified Email (none) matches nothing.
    .where(sql<boolean>`party_email.address = any(${emails.map((email) => email.toLowerCase())}::text[])`)
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("party_account")
            .select("party_account.id")
            .whereRef("party_account.party_id", "=", "party_email.party_id"),
        ),
      ),
    )
    .execute();
  return matches.length === 1 ? [matches[0]!.party_id] : [];
}

/** Whether someone only refers clients: their linked Parties, or (not linked yet) the one their Email will link. */
async function referrerOnly(server: PlatformServer, access: Access): Promise<boolean> {
  const linked = await readCallerParties(server.database, access.accountId);
  if (linked.length > 0) return referrersOnly(server, linked);
  const found = await partyToLink(server, access.accountId);
  if (found.length === 0) return false;
  const ways = await readPlatformWays(server, access, [{ action: "own-referral", way: "read" }]);
  return ways["own-referral:read"]! && referrersOnly(server, found);
}

/**
 * Where the platform's home (`/<locale>`) sends an account, for the site's route to redirect to (307): signed out,
 * nowhere (null: the welcome page with Sign In stays); signed in, its first area (`firstPlatformArea`: Home, each
 * Role's own start; Your Referrals for someone who only refers clients, linked yet or about to be by their Email),
 * among the areas the site has pages for when given; a signed-in account with no
 * area yet (a client whose account isn't linked to their Party) goes to Your Work, which says how it gets linked.
 * A signed-in account never sees the signed-out page.
 *
 * @example
 * // src/app/[locale]/(platform)/page.tsx
 * const destination = await readHomeDestination(server, access, { locale, areas: BUILT_AREAS });
 * if (destination) redirect(destination);
 * return <PlatformWelcomePage locale={locale} signInHref={signInAddress(locale, `/${locale}`)} />;
 */
export async function readHomeDestination(
  server: PlatformServer,
  access: Access | null,
  { locale, areas }: HomeDestinationOptions,
): Promise<string | null> {
  if (!access) return null;
  const built = areas ? new Set(areas) : undefined;
  const allowed = (await readPlatformAreaKeys(server, access)).filter((key) => !built || built.has(key));
  // Someone whose Parties are referrers and never clients has no work to see: their referrals come first, also on
  // their first visit, before their Account is linked to the Party their Email names (it is, after that answer).
  const referrals = !built || built.has("yourReferral");
  if (referrals && (await referrerOnly(server, access))) {
    const others = allowed.filter((key) => key !== "work" && key !== "yourReferral" && key !== "home");
    return firstPlatformArea({ locale, allowed: ["yourReferral", ...others] })!;
  }
  return firstPlatformArea({ locale, allowed }) ?? `/${locale}/work`;
}
