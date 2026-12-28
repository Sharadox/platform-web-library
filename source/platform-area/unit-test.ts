import { expect, test } from "vitest";
import {
  firstPlatformArea,
  PLATFORM_AREA_GROUPS,
  PLATFORM_AREAS,
  platformAreaGroups,
  platformAreaOfPath,
  platformAreas,
} from "@sharadox/platform-web-library/platform-area";

test("the areas follow the menu's order whatever order they are allowed in, in the reader's language", () => {
  const areas = platformAreas({ locale: "pt", allowed: ["work", "job", "feed"] });
  expect(areas.map((area) => [area.key, area.label, area.href])).toEqual([
    ["feed", "Tarefas", "/pt/feed"],
    ["job", "Trabalhos", "/pt/job"],
    ["work", "O Seu Trabalho", "/pt/work"],
  ]);
});

test("an area's sections become links to its page's sections", () => {
  const [feed] = platformAreas({
    locale: "en",
    allowed: ["feed"],
    sections: { feed: [{ key: "now", label: "Now" }] },
  });
  expect(feed!.sections).toEqual([{ key: "now", label: "Now", href: "#now" }]);
  expect(platformAreas({ locale: "en", allowed: ["job"] })[0]!.sections).toEqual([]);
});

test("nothing allowed shows nothing", () => {
  expect(platformAreas({ locale: "en", allowed: [] })).toEqual([]);
});

test("a path is in the area of its first segment, or of the area owning it", () => {
  expect(platformAreaOfPath("/en/job/12")).toBe("job");
  expect(platformAreaOfPath("/en/job/12/item/x")).toBe("job");
  expect(platformAreaOfPath("/pt/your-referral")).toBe("yourReferral");
  expect(platformAreaOfPath("/en/quotation/abc")).toBe("work");
  expect(platformAreaOfPath("/en/s/A-01")).toBe("scan");
  expect(platformAreaOfPath("/en")).toBeUndefined();
  expect(platformAreaOfPath("/en/nothing")).toBeUndefined();
});

test("home leads to the first area that isn't the scanner, or nowhere", () => {
  expect(firstPlatformArea({ locale: "en", allowed: ["job", "feed", "scan", "home"] })).toBe("/en/home");
  expect(firstPlatformArea({ locale: "en", allowed: ["job", "feed", "scan"] })).toBe("/en/feed");
  expect(firstPlatformArea({ locale: "pt", allowed: ["scan", "work"] })).toBe("/pt/work");
  expect(firstPlatformArea({ locale: "en", allowed: ["scan"] })).toBeUndefined();
});

test("every area has a unique segment, an icon, a group, and someone who may read it (Home: whoever reads another)", () => {
  expect(new Set(PLATFORM_AREAS.map((area) => area.segment)).size).toBe(PLATFORM_AREAS.length);
  const groups = new Set(PLATFORM_AREA_GROUPS.map((group) => group.key));
  for (const area of PLATFORM_AREAS) {
    expect(area.icon).toBeTruthy();
    expect(groups.has(area.group)).toBe(true);
    if (area.key !== "home") expect(area.read.length).toBeGreaterThan(0);
  }
  expect(PLATFORM_AREAS[0]).toMatchObject({ key: "home", segment: "home", read: [] });
});

test("the side menu's groups: Work, Clients, Company and Your Space, each with its areas in order; empty groups left out", () => {
  const groups = platformAreaGroups(
    platformAreas({
      locale: "en",
      allowed: [
        "home",
        "feed",
        "scan",
        "job",
        "client",
        "lead",
        "schedule",
        "stock",
        "finance",
        "report",
        "referral",
        "configuration",
        "work",
      ],
    }),
    "en",
  );
  expect(groups.map((group) => [group.label, group.areas.map((area) => area.key)])).toEqual([
    ["Work", ["home", "feed", "schedule", "job", "scan"]],
    ["Clients", ["lead", "client", "referral"]],
    ["Company", ["stock", "finance", "report", "configuration"]],
    ["Your Space", ["work"]],
  ]);
  expect(groups[0]!.areas[2]).toMatchObject({ icon: "calendar", href: "/en/schedule" });
  // The Feed is the work on its way, not something done: activity, never a checkmark.
  expect(groups[0]!.areas[1]).toMatchObject({ icon: "bolt", href: "/en/feed" });
  // A client: Home among their own areas, the only group.
  expect(
    platformAreaGroups(platformAreas({ locale: "pt", allowed: ["home", "work", "yourReferral"] }), "pt").map(
      (group) => [group.label, group.areas.map((area) => area.label)],
    ),
  ).toEqual([["O Seu Espaço", ["Início", "O Seu Trabalho", "As Suas Recomendações"]]]);
  // A manufacturer: Work only.
  expect(
    platformAreaGroups(platformAreas({ locale: "en", allowed: ["home", "feed", "scan", "job", "stock"] }), "en").map(
      (group) => group.key,
    ),
  ).toEqual(["work", "company"]);
  expect(platformAreaGroups([], "en")).toEqual([]);
});

test("a manufacturer's ways open the jobs (open ones), the scanner and stock (to receive goods)", () => {
  const ways = (key: string) => PLATFORM_AREAS.find((area) => area.key === key)!.read;
  expect(ways("job")).toContainEqual({ action: "open-job", way: "read" });
  expect(ways("scan")).toContainEqual({ action: "stock-arrival", way: "create" });
  expect(ways("stock")).toContainEqual({ action: "stock-arrival", way: "read" });
  expect(ways("stock")).toContainEqual({ action: "stock-arrival", way: "create" });
});

test("Reports: after Finance, read with report:read, in both languages", () => {
  const keys = PLATFORM_AREAS.map((area) => area.key);
  expect(keys.indexOf("report")).toBe(keys.indexOf("finance") + 1);
  expect(PLATFORM_AREAS.find((area) => area.key === "report")!.read).toEqual([{ action: "report", way: "read" }]);
  expect(platformAreas({ locale: "pt", allowed: ["report"] })).toEqual([
    {
      key: "report",
      label: "Relatórios",
      description: "Como está o negócio: o lucro de cada trabalho, e ficheiros para descarregar.",
      href: "/pt/report",
      sections: [],
      icon: "chart-bar",
      group: "company",
    },
  ]);
  expect(platformAreaOfPath("/en/report")).toBe("report");
});
