"use client";
import Link from "next/link";
import { Suspense, use, type ReactNode } from "react";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import styles from "./index.module.scss";
import type { HomeTile, HomeTileListProperties } from "@sharadox/platform-web-library/home-tile-list/type";

/** A tile's figure, once it is known; the tile leaves when the account can't see it. */
function Tile({ tile, look }: { tile: HomeTile; look: HomeTileListProperties["look"] }) {
  const value = use(tile.value);
  if (value === null) return null;
  return <Drawn tile={tile} look={look} value={<span className={styles.value}>{value}</span>} />;
}

/** A tile as a link: its figure, its words and its line. */
function Drawn({ tile, look, value }: { tile: HomeTile; look: HomeTileListProperties["look"]; value: ReactNode }) {
  return (
    <li>
      <Link href={tile.href} className={styles.tile} data-card="" data-zero={value === "0" || undefined}>
        {look === "figure" ? (
          <>
            <span className={styles.label}>{tile.label}</span>
            {value}
            {tile.note && <span className={styles.note}>{tile.note}</span>}
          </>
        ) : (
          <>
            {value}
            <span className={styles.text}>
              <span className={styles.label}>{tile.label}</span>
              {tile.note && <span className={styles.note}>{tile.note}</span>}
            </span>
          </>
        )}
      </Link>
    </li>
  );
}

/**
 * A home's figures, each a link to where it is dealt with (a card drawn as a link, marked `data-card`): large figures side by side (`figure`: the business at a
 * glance) or one line each with its count first (`row`: what needs action). Each figure streams in on its own, a
 * skeleton its size meanwhile; one the account can't see (null) leaves its tile out.
 *
 * @example
 * <HomeTileList locale="en" label="Needs Your Action" look="row" tiles={[{ key: "lead", label: "Leads to Answer", value: count, href: "/en/lead" }]} />
 */
export function HomeTileList({ label, tiles, look }: HomeTileListProperties) {
  return (
    <ul aria-label={label} className={styles.list} data-look={look}>
      {tiles.map((tile) => (
        <Suspense
          key={tile.key}
          fallback={
            <Drawn tile={tile} look={look} value={<SkeletonValue width={look === "figure" ? "4ch" : "2ch"} />} />
          }
        >
          <Tile tile={tile} look={look} />
        </Suspense>
      ))}
    </ul>
  );
}
