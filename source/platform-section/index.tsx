"use client";
import { Component, Suspense, type ReactNode } from "react";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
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
 * One section of an area's page, the place its side menu glides to: a heading, the line under it saying what the section is (required; `null` with a hidden title), and its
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
  hideTitle,
  untitled,
  fallback,
  unavailable,
  loading,
  children,
}: PlatformSectionProperties) {
  const titleId = `${id}-title`;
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
    <section
      id={id}
      className={styles.section}
      {...(hideTitle ? { "aria-label": title } : { "aria-labelledby": titleId })}
    >
      {!hideTitle && (
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {description && <div className={styles.description}>{description}</div>}
        </header>
      )}
      {content}
    </section>
  );
}
