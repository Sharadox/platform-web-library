"use client";
import { Component, Suspense, type ReactNode } from "react";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { Section } from "@sharadox/interface-web-library/section";
import styles from "./index.module.scss";
import type { PlatformSectionProperties } from "@sharadox/platform-web-library/platform-section/type";

/** Catches a section's failed read, so the rest of the page stays. */
class SectionBoundary extends Component<{ notice: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <p role="note" className={styles.notice}>
        {this.props.notice}
      </p>
    ) : (
      this.props.children
    );
  }
}

/**
 * One section of an area's page, the place its side menu glides to, drawn by interface-web-library's `Section`: a
 * heading, the line under it saying what the section is (required; `null` with a hidden title), its Add or primary
 * action in the heading's row (`action`, or an Add drawn deep in the content with `SectionAction`), and its
 * content in its own `Suspense` (its fallback the real card without the data, or a skeleton), so the page shows at
 * once and each section fills in by itself. A read that fails (refused, or the server down) says so in its place,
 * keeping the rest of the page (`untitled`: content that is its own titled section, with no region around it). It stops below the site's fixed bar when jumped to.
 *
 * @example
 * <PlatformSection id="now" title="Now" description="What was started and is ready." loading="Loading…" unavailable="Couldn't load this.">
 *   <FeedView feed={feed} … />
 * </PlatformSection>
 */
export function PlatformSection({
  id,
  title,
  description,
  action,
  hideTitle,
  untitled,
  fallback,
  unavailable,
  loading,
  children,
}: PlatformSectionProperties) {
  const content = (
    <SectionBoundary notice={unavailable}>
      <Suspense fallback={fallback ?? <Skeleton label={loading} shape="card" />}>{children}</Suspense>
    </SectionBoundary>
  );
  if (untitled)
    return (
      <div id={id} className={styles.section}>
        {content}
      </div>
    );
  return (
    <Section
      id={id}
      title={title}
      description={description}
      action={action}
      {...(hideTitle ? { hideTitle } : {})}
      className={styles.section}
    >
      {content}
    </Section>
  );
}
