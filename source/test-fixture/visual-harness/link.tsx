import type { AnchorHTMLAttributes } from "react";

/** next/link's stand-in in the harness: a plain anchor. */
export default function Link(properties: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...properties} />;
}
