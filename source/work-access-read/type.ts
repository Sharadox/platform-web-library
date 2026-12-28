/**
 * Whether a client page may show its thing: `open`, `sign-in` (no session: a visitor arriving by an email's link),
 * `not-yours` (signed in, but the thing is another Party's, or the account has no linked Party) or `missing`.
 */
export type WorkAccess = "open" | "sign-in" | "not-yours" | "missing";
