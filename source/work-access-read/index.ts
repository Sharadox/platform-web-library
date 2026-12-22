import type { WorkAccess } from "@sharadox/platform-web-library/work-access-read/type";

/** The registry's refusals that mean the thing isn't the caller's. */
const NOT_YOURS = new Set(["scope", "action", "authorization", "prohibition"]);

/**
 * What a client page's read says about who looks: `open` once it comes in, `sign-in` when there is no session (the
 * registry's `access`), `not-yours` when the registry refuses the caller's Access or scope, `missing` for a library's
 * `<thing>-missing`. Any other refusal rejects as it came, so the section says it couldn't be read.
 *
 * @example
 * const access = readWorkAccess(quotation); // "sign-in" for a visitor arriving with ?link=
 */
export async function readWorkAccess(read: Promise<unknown>): Promise<WorkAccess> {
  try {
    await read;
    return "open";
  } catch (error) {
    const reason = (error as { reason?: unknown }).reason;
    if (reason === "access") return "sign-in";
    if (typeof reason === "string" && NOT_YOURS.has(reason)) return "not-yours";
    if (typeof reason === "string" && reason.endsWith("-missing")) return "missing";
    throw error;
  }
}
