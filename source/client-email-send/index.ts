import { sql, type Kysely } from "kysely";
import { isCommunicationEnabled } from "@sharadox/account-web-library/communication-disabled";
import { emailAddressIndex } from "@sharadox/account-web-library/email-address-field";
import { readParty } from "@sharadox/party-web-library/party-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { createDocumentLink } from "@sharadox/platform-web-library/document-link-create";
import { writePlatformEmail } from "@sharadox/platform-web-library/platform-email-write";
import type { ClientEmail } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** How long a `?link=` opens its thing after the email carrying it. */
export const DOCUMENT_LINK_DAYS = 60;

/** Whether the linked account turned the Communication off for the Contact holding `address` (else it goes). */
async function turnedOff(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  { accountId, identifier, address }: { accountId: string; identifier: string; address: string },
) {
  // Emails are stored encrypted: the Contact is found by the address's blind index, which ignores case.
  const addressIndex = await emailAddressIndex(server.account.keyring, address);
  return onAccountPath(database, async (account) => {
    const { rows } = await sql<{ contact_id: string }>`
      select account_contact.contact_id
      from account_contact join email on email.contact_id = account_contact.contact_id
      where account_contact.account_id = ${accountId} and email.address_index = ${addressIndex}
    `.execute(account);
    const contactId = rows[0]?.contact_id;
    return (
      contactId !== undefined &&
      !(await isCommunicationEnabled(account, { accountId, identifier, type: "contact", contactId }))
    );
  });
}

/**
 * Emails a client or a referrer (a Party) in its language: to its main email, from the company's name at the server's
 * sending address, Reply-To `documents.email`, written by `writePlatformEmail`, with its attachments. A page with a
 * `link` gets a new `?link=` token opening that thing without signing in for `DOCUMENT_LINK_DAYS`. Answers whether it
 * was sent: not without a sender, nor to a Party without an email, nor, for an optional email, when the Party's account
 * turned it off for that email's Contact.
 *
 * @example
 * await sendClientEmail(server, transaction, { identifier: "quotation-sent", partyId, locale, values, page, attachments });
 */
export async function sendClientEmail(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  { identifier, partyId, locale, values, rows, page, attachments = [], optional = false }: ClientEmail,
): Promise<boolean> {
  if (!server.email) return false;
  const party = (await readParty(database, partyId))!;
  const to = party.emails[0];
  if (!to) return false;
  if (
    optional &&
    party.accountId &&
    (await turnedOff(server, database, { accountId: party.accountId, identifier, address: to }))
  )
    return false;
  let address: string | undefined;
  if (page && "address" in page) address = page.address;
  else if (page) {
    const now = server.now?.() ?? new Date();
    const token = page.link
      ? await createDocumentLink(database, {
          ...page.link,
          expiresAt: new Date(now.getTime() + DOCUMENT_LINK_DAYS * 86_400_000),
        })
      : undefined;
    address = `${server.siteAddress}/${locale}/${page.path}${token ? `?link=${token}` : ""}`;
  }
  const { configuration } = server;
  const email = writePlatformEmail(configuration, {
    identifier,
    locale,
    values,
    ...(rows ? { rows } : {}),
    ...(address ? { address } : {}),
    optional,
  });
  await server.email.sender.send({
    from: { name: configuration.company.name, address: server.email.from },
    to: { name: party.name, address: to },
    replyTo: configuration.documents.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    inlineImages: email.inlineImages,
    attachments: [...attachments],
  });
  return true;
}
