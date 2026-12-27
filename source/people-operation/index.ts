import type { Kysely } from "kysely";
import { z } from "zod";
import { addAccountRole, listAccountRoles, removeAccountRole } from "@sharadox/account-web-library/role";
import { readVerifiedEmails } from "@sharadox/account-web-library/verified-email-read";
import { decryptAccountName } from "@sharadox/account-web-library/account-name-field";
import { emailAddressIndex } from "@sharadox/account-web-library/email-address-field";
import { decryptIdentifierValue, identifierValueIndex } from "@sharadox/account-web-library/identifier-value-field";
import type { FieldKeyring } from "@sharadox/field-encryption-web-library/field-keyring/type";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { announceLinkedParty } from "@sharadox/platform-web-library/party-link-announce";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

type Database = Kysely<PlatformDatabase>;

const id = z.uuid();
const roleIdentifier = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** An account as staff see it to link it: its Name, Identifier and the staff member it is linked to, if one. */
const foundAccount = z.object({
  accountId: id,
  name: z.string(),
  identifier: z.string().nullable(),
  staffMemberId: id.nullable(),
});

/** Each account's Name and Identifier (none: an account without one yet), by id. */
async function readAccounts(database: Database, keyring: FieldKeyring, accountIds: readonly string[]) {
  if (accountIds.length === 0) return new Map<string, { name: string; identifier: string | null }>();
  const rows = await onAccountPath(database, (account) =>
    account
      .selectFrom("account")
      // Every account has an Identifier (the account system checks it at commit).
      .innerJoin("account_identifier", "account_identifier.account_id", "account.id")
      .innerJoin("identifier", "identifier.id", "account_identifier.identifier_id")
      .select(["account.id", "account.name_ciphertext", "identifier.value_ciphertext"])
      .where("account.id", "in", accountIds)
      .execute(),
  );
  const opened = await Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      name: await decryptAccountName(keyring, row.name_ciphertext),
      identifier: await decryptIdentifierValue(keyring, row.value_ciphertext),
    })),
  );
  return new Map(opened.map((row) => [row.id, { name: row.name, identifier: row.identifier }]));
}

/**
 * The account with this exact Identifier (without regard to case) or this exact verified Email: never a partial
 * match, so nobody lists the accounts by guessing.
 */
async function findAccounts(
  database: Database,
  keyring: FieldKeyring,
  { identifier, email }: { identifier?: string; email?: string },
) {
  // Identifiers and Emails are stored encrypted: they are found by their blind index, which ignores case.
  const index =
    identifier !== undefined
      ? await identifierValueIndex(keyring, identifier)
      : await emailAddressIndex(keyring, email!);
  const found = await onAccountPath(database, (account) =>
    identifier !== undefined
      ? account
          .selectFrom("account_identifier")
          .innerJoin("identifier", "identifier.id", "account_identifier.identifier_id")
          .select("account_identifier.account_id")
          .where("identifier.value_index", "=", index)
          .execute()
      : account
          .selectFrom("email")
          .innerJoin("account_contact", "account_contact.contact_id", "email.contact_id")
          .select("account_contact.account_id")
          .where("email.address_index", "=", index)
          .execute(),
  );
  const accountIds = [...new Set(found.map((row) => row.account_id))];
  const accounts = await readAccounts(database, keyring, accountIds);
  const staff =
    accountIds.length === 0
      ? []
      : await database
          .selectFrom("staff_member_account")
          .select(["account_id", "staff_member_id"])
          .where("account_id", "in", accountIds)
          .execute();
  return {
    items: accountIds.map((accountId) => ({
      accountId,
      ...accounts.get(accountId)!,
      staffMemberId: staff.find((row) => row.account_id === accountId)?.staff_member_id ?? null,
    })),
  };
}

/** The open choices, oldest first: each account, its Name, Identifier and verified Emails, and the clients it matches. */
async function listPartyChoices(database: Database, keyring: FieldKeyring) {
  const choices = await database
    .selectFrom("party_choice")
    .select(["id", "account_id", "created_at"])
    .orderBy("id")
    .execute();
  const parties = await database
    .selectFrom("party_choice_party")
    .innerJoin("party", "party.id", "party_choice_party.party_id")
    .select(["party_choice_party.party_choice_id", "party.id", "party.name"])
    .orderBy("party.name")
    .orderBy("party.id")
    .execute();
  const accounts = await readAccounts(
    database,
    keyring,
    choices.map((choice) => choice.account_id),
  );
  const items = [];
  for (const choice of choices)
    items.push({
      partyChoiceId: choice.id,
      accountId: choice.account_id,
      ...accounts.get(choice.account_id)!,
      emails: await onAccountPath(database, (account) => readVerifiedEmails(account, keyring, choice.account_id)),
      parties: parties
        .filter((party) => party.party_choice_id === choice.id)
        .map((party) => ({ partyId: party.id, name: party.name })),
      createdAt: choice.created_at,
    });
  return { items };
}

/** Links the account to the client staff chose among its choice's, closes the choice and tells the account. */
function resolvePartyChoice(
  server: PlatformServer,
  send: PlatformMessageSend | undefined,
  database: Database,
  { partyChoiceId, partyId }: { partyChoiceId: string; partyId: string },
) {
  return inTransaction(database, async (transaction) => {
    const choice = await transaction
      .selectFrom("party_choice")
      .select("account_id")
      .where("id", "=", partyChoiceId)
      .executeTakeFirst();
    if (!choice) throw new WorkRefusal("party-choice-missing", { partyChoiceId });
    const offered = await transaction
      .selectFrom("party_choice_party")
      .select("id")
      .where("party_choice_id", "=", partyChoiceId)
      .where("party_id", "=", partyId)
      .executeTakeFirst();
    if (!offered) throw new WorkRefusal("party-choice-party-unknown", { partyId });
    await linkParty(transaction, { partyId, accountId: choice.account_id });
    await transaction.deleteFrom("party_choice").where("id", "=", partyChoiceId).execute();
    await announceLinkedParty(server, transaction, { accountId: choice.account_id, partyId, send });
    return null;
  });
}

/** The platform's Application and the account that owns it (who the account system lets give Roles). */
async function readApplicationActor(server: PlatformServer, database: Database) {
  const applicationId = await readPlatformApplicationId({ ...server, database });
  const { owner_account_id } = await onAccountPath(database, (account) =>
    account
      .selectFrom("application")
      .select("owner_account_id")
      .where("id", "=", applicationId)
      .executeTakeFirstOrThrow(),
  );
  return { applicationId, actorAccountId: owner_account_id };
}

/** Refuses a Role the configuration doesn't declare (the Index and Ban Roles are never given by hand here). */
function checkStaffRole(server: PlatformServer, role: string): void {
  if (!server.configuration.roles.some((declared) => declared.identifier === role))
    throw new WorkRefusal("role-unknown", { role });
}

/** The configuration's Roles an account was given by hand in the platform, alphabetically. */
async function listStaffRoles(server: PlatformServer, database: Database, { accountId }: { accountId: string }) {
  const declared = new Set(server.configuration.roles.map((role) => role.identifier));
  const { items } = await onAccountPath(database, (account) => listAccountRoles(account, { accountId, limit: 100 }));
  return {
    items: items
      .filter(
        (role) =>
          role.applicationIdentifier.toLowerCase() === server.configuration.application.identifier.toLowerCase() &&
          declared.has(role.roleIdentifier),
      )
      .map((role) => role.roleIdentifier)
      .sort(),
  };
}

/** Gives or takes a staff Role, as the Application's owner (the account system's rule), refusing what can't be. */
async function setStaffRole(
  server: PlatformServer,
  database: Database,
  { accountId, role }: { accountId: string; role: string },
  given: boolean,
) {
  checkStaffRole(server, role);
  const actor = await readApplicationActor(server, database);
  const answer = await onAccountPath(database, async (account) => {
    const exists = await account.selectFrom("account").select("id").where("id", "=", accountId).executeTakeFirst();
    if (!exists) throw new WorkRefusal("account-missing", { accountId });
    const change = { ...actor, roleIdentifier: role, accountId };
    return given ? addAccountRole(account, change) : removeAccountRole(account, change);
  });
  // The owner always may: a Role the configuration declares but the account system lacks (not prepared yet) is all.
  if (!("added" in answer ? answer.added : answer.removed)) throw new WorkRefusal("role-unknown", { role });
  return null;
}

/**
 * The platform's own operations on people beside the staff's: `party-choice-list` (the accounts whose verified
 * Emails match several clients, with those clients, `client:read`) and `party-choice-resolve` (staff choose the
 * client: the account is linked, the choice closed, the account told its work is here; `client:write`);
 * `account-list` (the account with an exact Identifier or verified Email, for linking staff: Name, Identifier and
 * its staff member, nothing more; `staff-access:read`); `staff-role-list`, `staff-role-add` and `staff-role-remove`
 * (an account's platform Roles among the configuration's, never the Index or Ban Role; system administration,
 * `staff-access`, writing with a fresh Authentication). Each is `{ name, way, description, input, output, run }`, for
 * the registry.
 *
 * @example
 * const operations = createPeopleOperations(server, { send });
 * await operations["staff-role-add"].run(database, { accountId, role: "manufacturer" });
 */
export function createPeopleOperations(server: PlatformServer, { send }: { send?: PlatformMessageSend } = {}) {
  const roleChange = z.object({ accountId: id, role: roleIdentifier });
  return {
    "party-choice-list": {
      name: "party-choice-list",
      way: "read" as const,
      description:
        "Lists the open choices of a client, oldest first: each account whose verified Emails match several clients (its Name, Identifier and verified Emails) and the clients it matches, for staff to choose which is theirs.",
      input: z.object({}),
      output: z.object({
        items: z.array(
          z.object({
            partyChoiceId: id,
            accountId: id,
            name: z.string(),
            identifier: z.string().nullable(),
            emails: z.array(z.string()),
            parties: z.array(z.object({ partyId: id, name: z.string() })),
            createdAt: z.date(),
          }),
        ),
      }),
      run: (database: Database) => listPartyChoices(database, server.account.keyring),
    },
    "party-choice-resolve": {
      name: "party-choice-resolve",
      way: "write" as const,
      description:
        "Chooses the client of an account among those its choice offers: links the account to it (the person then sees its work), closes the choice and tells the account its work is here.",
      input: z.object({ partyChoiceId: id, partyId: id }),
      output: z.null(),
      run: (database: Database, input: { partyChoiceId: string; partyId: string }) =>
        resolvePartyChoice(server, send, database, input),
    },
    "account-list": {
      name: "account-list",
      way: "read" as const,
      description:
        "Finds the account with exactly this Identifier (without regard to case) or exactly this verified Email, for linking a staff member to it: its id, Name, Identifier and the staff member it is linked to. Never a partial match.",
      input: z.union([
        z.object({ identifier: z.string().min(1).max(50) }).strict(),
        z.object({ email: z.email().max(254) }).strict(),
      ]),
      output: z.object({ items: z.array(foundAccount) }),
      run: (database: Database, input: { identifier?: string; email?: string }) =>
        findAccounts(database, server.account.keyring, input),
    },
    "staff-role-list": {
      name: "staff-role-list",
      way: "read" as const,
      description:
        "Lists the platform Roles an account was given, among the company's configured ones, alphabetically.",
      input: z.object({ accountId: id }),
      output: z.object({ items: z.array(roleIdentifier) }),
      run: (database: Database, input: { accountId: string }) => listStaffRoles(server, database, input),
    },
    "staff-role-add": {
      name: "staff-role-add",
      way: "write" as const,
      description:
        "Gives an account one of the company's configured platform Roles (never the Index or Ban Role); giving it twice changes nothing.",
      input: roleChange,
      output: z.null(),
      run: (database: Database, input: { accountId: string; role: string }) =>
        setStaffRole(server, database, input, true),
    },
    "staff-role-remove": {
      name: "staff-role-remove",
      way: "write" as const,
      description: "Takes one of the company's configured platform Roles from an account.",
      input: roleChange,
      output: z.null(),
      run: (database: Database, input: { accountId: string; role: string }) =>
        setStaffRole(server, database, input, false),
    },
  };
}
