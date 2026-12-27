import { sql } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { decryptAccountName } from "@sharadox/account-web-library/account-name-field";
import { emailAddressIndex } from "@sharadox/account-web-library/email-address-field";
import { setHourlyCost } from "@sharadox/work-web-library/hourly-cost-set";
import { createStaffMember } from "@sharadox/work-web-library/staff-member-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformToday } from "@sharadox/platform-web-library/platform-today-read";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * Makes the configuration's `previewStaff` off production (never on `index`), all or nothing: for each Email an
 * account has, a staff member with the account's Name, linked to it, with its work types and, from today (the company's
 * date), its hourly cost. An account that has a staff member already keeps it as it is (staff's changes stay), and an
 * Email no account has yet is left for the next run. Answers how many staff members it made. `seedPlatform` runs it,
 * so both `preparePlatform` and the test-data reset bring the team back.
 *
 * @example
 * await seedPreviewStaff(server); // 5 the first time, then 0
 */
export async function seedPreviewStaff(server: PlatformServer): Promise<number> {
  const staff = server.configuration.previewStaff ?? [];
  if (server.account.application.branch === "index" || staff.length === 0) return 0;
  return inTransaction(server.database, async (database) => {
    let made = 0;
    const today = readPlatformToday(server);
    for (const member of staff) {
      const addressIndex = await emailAddressIndex(server.account.keyring, member.email);
      const account = await onAccountPath(database, (accountDatabase) =>
        accountDatabase
          .selectFrom("email")
          .innerJoin("account_contact", "account_contact.contact_id", "email.contact_id")
          .innerJoin("account", "account.id", "account_contact.account_id")
          .select(["account.id", "account.name_ciphertext"])
          .where("email.address_index", "=", addressIndex)
          .executeTakeFirst(),
      );
      if (!account) continue;
      const linked = await database
        .selectFrom("staff_member_account")
        .select("staff_member_id")
        .where("account_id", "=", account.id)
        .executeTakeFirst();
      if (linked) continue;
      const staffMemberId = await createStaffMember(database, {
        name: await decryptAccountName(server.account.keyring, account.name_ciphertext),
        accountId: account.id,
      });
      if (member.workTypes.length > 0)
        await database
          .insertInto("work_type_staff_member")
          .columns(["work_type_id", "staff_member_id"])
          .expression((expression) =>
            expression
              .selectFrom("work_type")
              .select(["work_type.id", expression.val(staffMemberId).as("staff_member_id")])
              .where(
                sql<boolean>`lower(identifier) = any(${sql.val(member.workTypes.map((type) => type.toLowerCase()))}::text[])`,
              ),
          )
          .execute();
      if (member.hourlyCost)
        await setHourlyCost(database, { staffMemberId, amount: member.hourlyCost.amount, effectiveFrom: today });
      made += 1;
    }
    return made;
  });
}
