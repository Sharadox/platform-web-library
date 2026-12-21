import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's Application id in the account system (`configuration.application.identifier`, case ignored), for
 * Communications, `asPlatformActor` and Accesses. Throws when `preparePlatform` hasn't set it up.
 *
 * @example
 * const applicationId = await readPlatformApplicationId(server);
 */
export async function readPlatformApplicationId(server: PlatformServer): Promise<string> {
  const { identifier } = server.configuration.application;
  const application = await onAccountPath(server.database, (database) =>
    database
      .selectFrom("application")
      .select("id")
      .where((expression) => expression(expression.fn("lower", ["identifier"]), "=", identifier.toLowerCase()))
      .executeTakeFirst(),
  );
  if (!application) throw new Error(`the platform's Application "${identifier}" is not set up (preparePlatform)`);
  return application.id;
}
