import type { Kysely } from "kysely";
import { sql } from "kysely";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** The kinds of display numbers a company counts. */
const KINDS = ["job", "quotation"] as const;

/**
 * Starts the running counts where the company's own stood (`quotation.continueFrom`: `{ quotation: 53 }` makes the
 * next quotation 54), in work-web-library's `sequence` table: only a count that hasn't started, so it never moves one
 * back or forward. `preparePlatform` runs it on every deploy, and the test-data reset after emptying the counts.
 * `checkPlatformConfiguration` refuses it for a yearly count, which starts again each year.
 *
 * @example
 * await writeNumberingStart(database, configuration);
 */
export async function writeNumberingStart(
  database: Kysely<PlatformDatabase>,
  configuration: PlatformConfiguration,
): Promise<void> {
  for (const kind of KINDS) {
    const lastValue = configuration.quotation.continueFrom?.[kind];
    if (lastValue === undefined) continue;
    await database
      .insertInto("sequence")
      .values({ identifier: kind, last_value: lastValue })
      .onConflict((conflict) => conflict.expression(sql`lower(identifier)`).doNothing())
      .execute();
  }
}
