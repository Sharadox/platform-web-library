const HEADINGS = "h1, h2, h3, h4, h5, h6, [role=heading]";

/** A heading's words as read: spaces folded, case ignored. */
const wordsOf = (element: Element) => (element.textContent ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Every section heading of a drawn page whose next heading (the first title of its content: a card's, a list's)
 * says the same words again, as "<section> › <repeated>". A page shows each title once.
 *
 * @example
 * expect(repeatedHeadings(container)).toEqual([]);
 */
export function repeatedHeadings(root: ParentNode): string[] {
  const repeated: string[] = [];
  for (const section of root.querySelectorAll("section[aria-labelledby]")) {
    const own = section.ownerDocument.getElementById(section.getAttribute("aria-labelledby")!);
    if (!own || !section.contains(own)) continue;
    const title = wordsOf(own);
    const next = [...section.querySelectorAll(HEADINGS)].find((heading) => heading !== own);
    if (title !== "" && next && wordsOf(next) === title) repeated.push(`${title} › ${next.tagName.toLowerCase()}`);
  }
  return repeated;
}
