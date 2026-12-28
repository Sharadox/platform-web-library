import type { PlatformAccess } from "@sharadox/platform-web-library/platform-operation/type";

/**
 * An access alternative as text: `job:read`, or with its scope, `own-work:read (own)`.
 *
 * @example
 * describeAccess({ action: "assigned-task", way: "write", scope }); // "assigned-task:write (assigned)"
 */
export function describeAccess(access: PlatformAccess): string {
  return `${access.action}:${access.way}${access.scope ? ` (${access.scope.name})` : ""}`;
}
