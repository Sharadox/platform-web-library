"use client";
import { use } from "react";
import styles from "./index.module.scss";
import type { AllowedContentProperties } from "@sharadox/platform-web-library/allowed-content/type";

/**
 * A section's content, shown only when the account may read it, else a short note in its place: the screens follow
 * what the Roles allow (the server still refuses). Suspends while `allowed` is on its way.
 *
 * @example
 * <AllowedContent allowed={screen.may("supplier", "read")} notice={say(PLATFORM_WORDS.common.unreadable, locale)}>
 *   <PartyTable … />
 * </AllowedContent>
 */
export function AllowedContent({ allowed, notice, children }: AllowedContentProperties) {
  if (use(allowed)) return children;
  return (
    <p role="note" className={styles.notice}>
      {notice}
    </p>
  );
}
