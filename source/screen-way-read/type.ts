import type { Way } from "@sharadox/account-web-library/way/type";

/** One way of a platform Action. */
export interface ScreenWay {
  action: string;
  way: Way;
}

/** Each control of a screen and the ways that allow it (any one is enough; none: never). */
export type ScreenWays<Key extends string> = Readonly<Record<Key, readonly ScreenWay[]>>;
