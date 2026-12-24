"use client";
import { usePageFollow } from "@sharadox/platform-web-library/page-follow";
import type { PageFollowerProperties } from "@sharadox/platform-web-library/page-follower/type";

/**
 * Draws nothing: placed on a server page, keeps it up to date with what others change (`usePageFollow`: read again on
 * coming back to the tab or the window, and every `everySeconds` while seen).
 *
 * @example
 * <PageFollower />
 */
export function PageFollower({ everySeconds }: PageFollowerProperties) {
  usePageFollow(everySeconds);
  return null;
}
