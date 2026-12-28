import type { ScreenRefusal } from "@sharadox/interface-web-library/screen-action/type";

/** What a screen's operation answers: its result once done, or why not (a reason the screens explain). */
export type PlatformScreenAnswer = { result: unknown } | ScreenRefusal;

/**
 * The site's one server action for every screen: runs an operation of the registry with the session's Access
 * (`performPlatformOperation`), exactly as the API would.
 */
export type PlatformPerform = (name: string, input?: unknown) => Promise<PlatformScreenAnswer>;
