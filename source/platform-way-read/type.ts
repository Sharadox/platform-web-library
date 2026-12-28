import type { Way } from "@sharadox/account-web-library/way/type";

/** A way of a platform Action to ask about. */
export interface PlatformWay {
  action: string;
  way: Way;
}

/** Whether the account may do each way asked, by `<action>:<way>` (`"job:create": true`). */
export type PlatformWays = Readonly<Record<string, boolean>>;
