// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ReactNode } from "react";
import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { WORK_JOB_SECTIONS } from "@sharadox/platform-web-library/work-area-words";
import type { PlatformAreaOptions } from "@sharadox/platform-web-library/platform-area/type";

let path = "/en/feed";

const ALLOWED: PlatformAreaOptions["allowed"] = ["feed", "job", "stock", "work"];
const SECTIONS: PlatformAreaOptions["sections"] = {
  feed: [
    { key: "avatar", label: "Avatar" },
    { key: "name", label: "Name" },
    { key: "identifier", label: "Identifier" },
  ],
};
/** A section as an area's page draws it. */
const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} aria-label={title}>
    {children}
  </section>
);
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const glideTo = vi.fn();
vi.mock("@sharadox/scroll-web-library/glide", () => ({ glideTo: (top: number) => glideTo(top) }));

/** Puts each section's top at `tops[id]` pixels from the top of the screen. */
const place = (tops: Record<string, number>) => {
  for (const [id, top] of Object.entries(tops))
    document.getElementById(id)!.getBoundingClientRect = () => ({ top }) as DOMRect;
};
/** Scrolls the page to `y` and lets the next frame run. */
const scroll = (y: number) =>
  act(() => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    fireEvent.scroll(window);
    vi.advanceTimersToNextFrame();
  });
beforeEach(() => {
  glideTo.mockClear();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout"] });
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 10_000, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const security = () => (
  <PlatformShell
    locale="en"
    areas={platformAreas({ locale: "en", allowed: ALLOWED, sections: SECTIONS })}
    top={<p>Timer running</p>}
  >
    <Section id="avatar" title="Avatar">
      <p>Avatar picture</p>
    </Section>
    <Section id="name" title="Name">
      <p>Name value</p>
    </Section>
    <Section id="identifier" title="Identifier">
      <p>Identifier value</p>
    </Section>
  </PlatformShell>
);

test("the areas in the side menu's groups, the area's heading, and its sections to jump to", () => {
  path = "/en/feed";
  render(security());
  const areas = screen.getByRole("navigation", { name: "Application" });
  expect(
    within(areas)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Feed", "Jobs", "Stock", "Your Work"]);
  expect(
    within(areas)
      .getAllByRole("list")
      .map((list) => list.getAttribute("aria-label")),
  ).toEqual(["Work", "Company", "Your Space"]);
  // The menu folds to its icons, remembered on this browser.
  expect(screen.getByRole("button", { name: "Collapse the Menu" })).toBeTruthy();
  expect(within(areas).getByRole("link", { name: "Feed" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Feed");
  // Under the area's title, what the area is, in plain words.
  expect(screen.getByRole("heading", { level: 1 }).nextElementSibling!.textContent).toBe(
    "Your tasks for today and what comes next. Start, pause or finish each one as you work.",
  );
  expect(screen.getByText("Timer running")).toBeTruthy();
  const sections = screen.getByRole("navigation", { name: "On This Page" });
  const devices = within(sections).getByRole("link", { name: "Name" });
  expect(devices.getAttribute("href")).toBe("#name");
  expect(within(sections).getByRole("link", { name: "Avatar" }).getAttribute("aria-current")).toBe("true");
  expect(screen.getByRole("region", { name: "Name" }).textContent).toContain("Name value");
  // The heading and what the area is for come first, then the sections to jump to (across, on a phone).
  expect(
    screen.getByRole("heading", { level: 1 }).compareDocumentPosition(sections) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("on a phone the sections to jump to scroll sideways, the edge with more past it faded rather than cut", () => {
  path = "/en/feed";
  render(security());
  const sections = screen.getByRole("navigation", { name: "On This Page" });
  Object.defineProperty(sections, "clientWidth", { value: 358, configurable: true });
  Object.defineProperty(sections, "scrollWidth", { value: 493, configurable: true });
  Object.defineProperty(sections, "scrollLeft", { value: 60, configurable: true });
  fireEvent.scroll(sections);
  expect(sections.style.maskImage).toBe(
    "linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent)",
  );
});

test("every area's heading says what the area is for, under it", () => {
  path = "/en/feed";
  render(security());
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.nextElementSibling!.textContent).toBe(
    "Your tasks for today and what comes next. Start, pause or finish each one as you work.",
  );
});

test("a jump glides to its section (under the bar) and marks it; reading further down moves the mark", () => {
  path = "/en/feed";
  render(security());
  const sections = screen.getByRole("navigation", { name: "On This Page" });
  place({ avatar: 100, name: 900, identifier: 1_600 });
  fireEvent.click(within(sections).getByRole("link", { name: "Identifier" }));
  expect(glideTo).toHaveBeenCalledWith(1_600);
  expect(window.location.hash).toBe("#identifier");
  expect(within(sections).getByRole("link", { name: "Identifier" }).getAttribute("aria-current")).toBe("true");
  // While the jump holds, scrolling doesn't move the mark; once the reader scrolls themselves, it follows.
  scroll(10);
  expect(within(sections).getByRole("link", { name: "Identifier" }).getAttribute("aria-current")).toBe("true");
  fireEvent.wheel(window);
  place({ avatar: -800, name: 100, identifier: 700 });
  scroll(900);
  expect(within(sections).getByRole("link", { name: "Name" }).getAttribute("aria-current")).toBe("true");
  place({ avatar: 100, name: 900, identifier: 1_600 });
  scroll(0);
  expect(within(sections).getByRole("link", { name: "Avatar" }).getAttribute("aria-current")).toBe("true");
  // Above the first section, the first is the one read.
  place({ avatar: 400, name: 900, identifier: 1_600 });
  scroll(5);
  expect(within(sections).getByRole("link", { name: "Avatar" }).getAttribute("aria-current")).toBe("true");
  // At the very bottom, the last section is the one read, however short.
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 1_000, configurable: true });
  scroll(1_000 - window.innerHeight + 5);
  expect(within(sections).getByRole("link", { name: "Identifier" }).getAttribute("aria-current")).toBe("true");
  // A click that opens a new tab is left to the browser.
  fireEvent.click(within(sections).getByRole("link", { name: "Identifier" }), { metaKey: true });
  expect(glideTo).toHaveBeenCalledOnce();
  // Many scroll events wait for one frame; with no sections on the page, the mark stays.
  document.getElementById("name")!.id = "gone";
  document.getElementById("avatar")!.id = "gone-too";
  document.getElementById("identifier")!.id = "gone-also";
  fireEvent.wheel(window);
  act(() => {
    fireEvent.scroll(window);
    fireEvent.scroll(window);
    vi.advanceTimersToNextFrame();
  });
  expect(within(sections).getByRole("link", { name: "Identifier" }).getAttribute("aria-current")).toBe("true");
});

test("after a jump, the glide is aimed again while what is above fills in, until the reader scrolls or time passes", () => {
  path = "/en/feed";
  let resized: () => void = () => {};
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) {
      let on = true;
      resized = () => on && callback();
      this.disconnect = () => void (on = false);
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  render(security());
  place({ identifier: 1_000 });
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "On This Page" })).getByRole("link", { name: "Identifier" }),
  );
  place({ identifier: 1_400 });
  act(() => resized());
  expect(glideTo).toHaveBeenLastCalledWith(1_400);
  fireEvent.keyDown(window);
  act(() => resized());
  expect(glideTo).toHaveBeenCalledTimes(2);
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "On This Page" })).getByRole("link", { name: "Identifier" }),
  );
  act(() => vi.advanceTimersByTime(3_000));
  act(() => resized());
  expect(glideTo).toHaveBeenCalledTimes(3);
});

test("a jump while the area's page is still on its way: marked and in the address at once, glided to once it shows", () => {
  path = "/en/feed";
  let resized: () => void = () => {};
  globalThis.ResizeObserver = class {
    constructor(callback: () => void) {
      resized = callback;
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  render(security());
  document.getElementById("name")!.id = "not-yet";
  const sections = screen.getByRole("navigation", { name: "On This Page" });
  fireEvent.click(within(sections).getByRole("link", { name: "Name" }));
  expect(window.location.hash).toBe("#name");
  expect(within(sections).getByRole("link", { name: "Name" }).getAttribute("aria-current")).toBe("true");
  expect(glideTo).not.toHaveBeenCalled();
  act(() => resized());
  expect(glideTo).not.toHaveBeenCalled();
  document.getElementById("not-yet")!.id = "name";
  place({ name: 900 });
  act(() => resized());
  expect(glideTo).toHaveBeenLastCalledWith(900);
  window.location.hash = "";
});

test("an address with a section opens there", () => {
  path = "/en/feed";
  window.location.hash = "#name";
  const scrolled = vi.fn();
  Element.prototype.scrollIntoView = scrolled;
  render(security());
  expect(scrolled).toHaveBeenCalledWith({ block: "start" });
  act(() => vi.advanceTimersToNextFrame());
  expect(
    within(screen.getByRole("navigation", { name: "On This Page" }))
      .getByRole("link", { name: "Name" })
      .getAttribute("aria-current"),
  ).toBe("true");
  window.location.hash = "";
});

test("one section needs no side menu; a page of an area is in it; outside the areas nothing is marked", () => {
  path = "/pt/work/12";
  const areas = platformAreas({ locale: "pt", allowed: ALLOWED, sections: { job: [{ key: "list", label: "Lista" }] } });
  const { rerender } = render(
    <PlatformShell locale="pt" areas={areas}>
      <p>Trabalho</p>
    </PlatformShell>,
  );
  expect(screen.queryByRole("navigation", { name: "Nesta Página" })).toBeNull();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("O Seu Trabalho");
  // Without a side menu, the page takes the whole width.
  expect(screen.getByRole("heading", { level: 1 }).closest("[data-sections]")).toBeNull();
  path = "/pt/configuration";
  rerender(
    <PlatformShell locale="pt" areas={areas}>
      <p />
    </PlatformShell>,
  );
  expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  expect(screen.queryByRole("link", { current: "page" })).toBeNull();
});

test("moving to another area marks its first section", () => {
  path = "/en/feed";
  const sections = {
    ...SECTIONS,
    stock: [
      { key: "items", label: "Items" },
      { key: "orders", label: "Orders" },
    ],
  };
  const areas = platformAreas({ locale: "en", allowed: ALLOWED, sections });
  const { rerender } = render(
    <PlatformShell locale="en" areas={areas}>
      <p />
    </PlatformShell>,
  );
  path = "/en/stock";
  rerender(
    <PlatformShell locale="en" areas={areas}>
      <p />
    </PlatformShell>,
  );
  const menu = screen.getByRole("navigation", { name: "On This Page" });
  expect(within(menu).getByRole("link", { name: "Items" }).getAttribute("aria-current")).toBe("true");
});

test("a job's page: its parts are its own tabs (no section menu, never the job list's), and no Jobs heading", () => {
  path = "/en/job/018f0000-0000-7000-8000-000000000012";
  const sections = {
    job: [
      { key: "active", label: "Active" },
      { key: "done", label: "Done" },
    ],
  };
  render(
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ALLOWED, sections })}>
      <h1>Job 1012</h1>
      <Section id="summary" title="Summary">
        <p />
      </Section>
      <Section id="items" title="Items">
        <p />
      </Section>
      <Section id="payments" title="Payments">
        <p />
      </Section>
    </PlatformShell>,
  );
  expect(screen.queryByRole("navigation", { name: "On This Page" })).toBeNull();
  // The page's own heading (the job's number) is its only one.
  expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual(["Job 1012"]);
});

test("a client's job page (/work/<job>): the job's sections, not Your Work's", () => {
  path = "/en/work/018f0000-0000-7000-8000-000000000012";
  const sections = {
    work: [
      { key: "to-do", label: "To Do" },
      { key: "active", label: "Active" },
    ],
  };
  render(
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ALLOWED, sections })}>
      {["status", "item", "visits"].map((id) => (
        <Section key={id} id={id} title={id}>
          <p />
        </Section>
      ))}
    </PlatformShell>,
  );
  const menu = screen.getByRole("navigation", { name: "On This Page" });
  expect(
    within(menu)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(["#status", "#item", "#visits"]);
  expect(
    within(menu)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(
    WORK_JOB_SECTIONS.filter(({ key }) => ["status", "item", "visits"].includes(key)).map(({ label }) => label.en),
  );
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your Work");
});

test("an item's page and another thing's page: no side menu, never their area's list sections", () => {
  const sections = {
    job: [
      { key: "active", label: "Active" },
      { key: "done", label: "Done" },
    ],
    stock: [
      { key: "items", label: "Items" },
      { key: "orders", label: "Orders" },
    ],
  };
  const areas = platformAreas({ locale: "en", allowed: ALLOWED, sections });
  path = "/en/job/12/item/34";
  const { rerender } = render(
    <PlatformShell locale="en" areas={areas}>
      <h1>Sofa</h1>
    </PlatformShell>,
  );
  expect(screen.queryByRole("navigation", { name: "On This Page" })).toBeNull();
  expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual(["Sofa"]);
  path = "/en/stock/56";
  rerender(
    <PlatformShell locale="en" areas={areas}>
      <p />
    </PlatformShell>,
  );
  expect(screen.queryByRole("navigation", { name: "On This Page" })).toBeNull();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Stock");
});

test("with the site's phone menu showing, the areas and the search live in it, not beside the page; a tap closes the menu", async () => {
  path = "/en/feed";
  const toggle = document.createElement("button");
  toggle.setAttribute("data-menu-toggle", "");
  toggle.setAttribute("aria-expanded", "false");
  const close = vi.fn(() => toggle.setAttribute("aria-expanded", "false"));
  toggle.addEventListener("click", close);
  document.body.append(toggle);
  render(security());
  // The toggle shows: the side menu hides (a phone has no room beside the page).
  const row = document.querySelector<HTMLElement>('nav[aria-label="Application"]')!.closest("aside")!;
  expect(row.hidden).toBe(true);
  // The menu opens, with its slot: the areas come into it.
  const slot = document.createElement("div");
  slot.setAttribute("data-menu-slot", "");
  toggle.setAttribute("aria-expanded", "true");
  await act(async () => document.body.append(slot));
  const inMenu = within(slot).getByRole("navigation", { name: "Application" });
  expect(
    within(inMenu)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Feed", "Jobs", "Stock", "Your Work"]);
  expect(within(inMenu).getByRole("link", { name: "Feed" }).getAttribute("aria-current")).toBe("page");
  // No folding inside the phone's menu.
  expect(within(slot).queryByRole("button", { name: "Collapse the Menu" })).toBeNull();
  fireEvent.click(within(inMenu).getByRole("link", { name: "Jobs" }));
  expect(close).toHaveBeenCalledTimes(1);
  // The toggle hidden again (a wider screen): the row is back, and the menu's copy goes with its slot.
  toggle.style.display = "none";
  await act(async () => slot.remove());
  expect(row.hidden).toBe(false);
  expect(screen.getAllByRole("navigation", { name: "Application" })).toHaveLength(1);
  toggle.remove();
});

test("no area at all: no menu and nothing drawn before the page (never a line separating nothing)", () => {
  path = "/en/feed";
  const { container } = render(
    <PlatformShell locale="en" areas={[]}>
      <p>Signed out</p>
    </PlatformShell>,
  );
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(container.querySelector("aside")).toBeNull();
  const shell = container.firstElementChild!;
  expect(shell.hasAttribute("data-menu")).toBe(false);
  expect(screen.getByText("Signed out")).toBeTruthy();
});

test("Home draws its own heading: the shell adds none", () => {
  path = "/en/home";
  render(
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ["home", ...ALLOWED] })}>
      <h1>Good Morning</h1>
    </PlatformShell>,
  );
  expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual(["Good Morning"]);
  expect(
    within(screen.getByRole("navigation", { name: "Application" }))
      .getByRole("link", { name: "Home" })
      .getAttribute("aria-current"),
  ).toBe("page");
});

test("the search: a button above the menu (and Ctrl+K) opens it, the actions suggested, what is typed asked", async () => {
  path = "/en/feed";
  const search = vi.fn(async () => [
    { key: "job", label: "Jobs", results: [{ key: "1", label: "Job 2026/1", href: "/en/job/1" }] },
  ]);
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  render(
    <PlatformShell
      locale="en"
      areas={platformAreas({ locale: "en", allowed: ALLOWED })}
      search={search}
      suggestions={[{ key: "action", label: "Actions", results: [{ key: "add", label: "Add Job", href: "/en/job" }] }]}
    >
      <p />
    </PlatformShell>,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Search/ }));
  expect(screen.getByRole("option", { name: "Add Job" })).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "Search Everything" }), { target: { value: "2026/1" } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(search).toHaveBeenCalledWith("2026/1");
  expect(screen.getByRole("option", { name: "Job 2026/1" })).toBeTruthy();
});

test("the search without suggestions offers nothing before anything is typed", () => {
  path = "/en/feed";
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  render(
    <PlatformShell locale="en" areas={platformAreas({ locale: "en", allowed: ALLOWED })} search={async () => []}>
      <p />
    </PlatformShell>,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Search/ }));
  expect(screen.queryAllByRole("option")).toHaveLength(0);
});

test("the shell's plain links rule weighs nothing, so a link drawn as an interface Button (Sign In) keeps its colors", () => {
  const stylesheet = readFileSync("source/platform-shell/index.module.scss", "utf8");
  // The rule for every link inside the shell, at its top level: `.shell a` would outweigh a Button's `.primary`.
  const start = stylesheet.indexOf(".shell {");
  const shell = stylesheet.slice(start, stylesheet.indexOf("\n}\n", start));
  expect(shell).not.toMatch(/^ {2}a \{/m);
  expect(stylesheet).toMatch(/^:where\(\.shell\) :where\(a\) \{/m);
});
