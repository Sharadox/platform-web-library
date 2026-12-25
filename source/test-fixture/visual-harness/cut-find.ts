/**
 * What is cut off sideways inside a container, a dialog or the page (run in the page): each box (a card, a field, a
 * button) holding more than its own width, whether it clips it or lets it spill, and each element drawn past the
 * container's sides, described by its tag,
 * class and widths. Self-contained, as Playwright sends its source to the page.
 */
export function findCutInside(container: Element): string[] {
  const name = (element: Element) =>
    `<${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? ` class="${element.className}"` : ""}>`;
  const box = container.getBoundingClientRect();
  const cut: string[] = [];
  for (const element of Array.from(container.querySelectorAll("*"))) {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;
    // A row of tabs that scrolls sideways on purpose (its own styled scrollbar, under the finger on a phone): its tabs
    // are all there to reach, none cut.
    const tabs = element.closest('[role="tablist"]');
    if (tabs && ["auto", "scroll"].includes(getComputedStyle(tabs).overflowX)) continue;
    const rect = element.getBoundingClientRect();
    // Hidden to the eye (a visually hidden label or input): nothing to cut.
    if (rect.width <= 1 || rect.height <= 1) continue;
    // A box (inline text measures no width of its own) holding more than its width: cut, or spilling out of it. One
    // that ends its text with an ellipsis (a select's chosen value) shortens it on purpose, and says so.
    const shortened = style.textOverflow === "ellipsis" && style.overflowX !== "visible";
    if (!style.display.startsWith("inline") && !shortened && element.scrollWidth > element.clientWidth + 1)
      cut.push(`${name(element)} holds ${element.scrollWidth} px in ${element.clientWidth} px`);
    else if (rect.left < box.left - 1 || rect.right > box.right + 1)
      cut.push(
        `${name(element)} reaches ${Math.round(rect.left - box.left)}–${Math.round(rect.right - box.left)} px of ${Math.round(box.width)} px`,
      );
  }
  return cut;
}
