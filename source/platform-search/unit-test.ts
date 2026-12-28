import { expect, test } from "vitest";
import { platformSearchSuggestions, searchPlatform } from "@sharadox/platform-web-library/platform-search";
import { createFixtureScreen } from "../test-fixture/screen-fixture";

const page = <Item>(items: Item[]) => ({ items, nextCursor: null });
const RESULTS = {
  "job-list": (input: unknown) => {
    const { search } = input as { search: string };
    return page(
      [
        { id: "j1", number: "1001", title: "Living Room Curtains", clientPartyId: "ana", state: "in-progress" },
        { id: "j2", number: "1012", title: "Sofa Upholstery", clientPartyId: "rui", state: "quoted" },
      ].filter((job) => `${job.number} ${job.title}`.toLowerCase().includes(search.toLowerCase())),
    );
  },
  "party-read": (input: unknown) => ({ id: (input as { partyId: string }).partyId, name: "Ana Silva" }),
  "party-list": (input: unknown) =>
    page(
      (input as { search: string }).search === "ana"
        ? [{ id: "ana", name: "Ana Silva", kind: "person", roles: ["client"], email: "ana@example.com", linked: true }]
        : (input as { search: string }).search === "tecidos"
          ? [{ id: "tec", name: "Tecidos Lda", kind: "company", roles: ["supplier"], email: null, linked: false }]
          : [],
    ),
  "lead-list": page([
    { id: "l1", messageText: "Curtains for a hotel in Almancil", partyId: "ana", state: "new" },
    { id: "l2", messageText: "Cushions", partyId: null, state: "new" },
  ]),
  "stock-item-list": (input: unknown) =>
    page(
      (input as { search: string }).search === "linen"
        ? [{ id: "s1", name: "Linen Natural", sku: "LIN-01", unit: "meter" }]
        : [],
    ),
  "payment-request-list": page([
    { id: "p1", number: "2027/1", payerPartyId: "ana", jobId: "j1" },
    { id: "p2", number: "2027/7", payerPartyId: "ana", jobId: "j1" },
  ]),
  "quotation-list": page([
    { id: "q2", jobId: "j2", clientPartyId: "rui", version: 2, number: "2027/12", state: "sent" },
    { id: "q1", jobId: "j2", clientPartyId: "rui", version: 1, number: "2027/12", state: "superseded" },
    { id: "q3", jobId: "j1", clientPartyId: "ana", version: 1, number: "2027/3", state: "accepted" },
  ]),
};

test("finds jobs by number or title, with their client; documents by number; in the reader's language", async () => {
  const screen = createFixtureScreen({ results: RESULTS });
  const groups = await searchPlatform(screen, "10");
  expect(groups.map((group) => group.label)).toEqual(["Jobs"]);
  expect(groups[0]!.results).toEqual([
    {
      key: "job-j1",
      label: "Job 1001",
      description: "Living Room Curtains · Ana Silva",
      href: "/en/job/j1",
      icon: "wrench",
    },
    {
      key: "job-j2",
      label: "Job 1012",
      description: "Sofa Upholstery · Ana Silva",
      href: "/en/job/j2",
      icon: "wrench",
    },
  ]);
  const documents = await searchPlatform(screen, "2027/1");
  expect(documents.map((group) => group.label)).toEqual(["Documents"]);
  expect(documents[0]!.results).toEqual([
    { key: "payment-request-p1", label: "Payment Request 2027/1", href: "/en/payment-request/p1", icon: "euro" },
    // A quotation by its number, its newest version, to its job's Money tab.
    {
      key: "quotation-q2",
      label: "Quotation 2027/12",
      description: "Version 2",
      href: "/en/job/j2#money",
      icon: "document-check",
    },
  ]);
  const portuguese = await searchPlatform(createFixtureScreen({ locale: "pt", results: RESULTS }), "1012");
  expect(portuguese[0]!.results[0]).toMatchObject({ label: "Trabalho 1012", href: "/pt/job/j2" });
  expect((await searchPlatform(createFixtureScreen({ locale: "pt", results: RESULTS }), "2027/3"))[0]!.results).toEqual(
    [
      {
        key: "quotation-q3",
        label: "Orçamento 2027/3",
        description: "Versão 1",
        href: "/pt/job/j1#money",
        icon: "document-check",
      },
    ],
  );
});

test("finds clients and suppliers, leads by their words or their person, materials by name or SKU, and actions", async () => {
  const screen = createFixtureScreen({ results: RESULTS });
  const clients = await searchPlatform(screen, "ana");
  expect(clients.map((group) => group.key)).toEqual(["party", "lead"]);
  expect(clients[0]!.results).toEqual([
    { key: "party-ana", label: "Ana Silva", description: "ana@example.com", href: "/en/client/ana", icon: "users" },
  ]);
  expect(clients[1]!.results).toEqual([
    {
      key: "lead-l1",
      label: "Ana Silva",
      description: "Curtains for a hotel in Almancil",
      href: "/en/lead#lead-l1",
      icon: "email",
    },
  ]);
  // A supplier without an email; a lead without its person (its words name it).
  expect((await searchPlatform(screen, "tecidos"))[0]!.results).toEqual([
    { key: "party-tec", label: "Tecidos Lda", href: "/en/client/tec", icon: "users" },
  ]);
  expect((await searchPlatform(screen, "cushions"))[0]!.results[0]).toMatchObject({
    label: "Lead",
    description: "Cushions",
  });
  const linen = await searchPlatform(screen, "linen");
  expect(linen).toEqual([
    {
      key: "material",
      label: "Materials",
      results: [
        { key: "material-s1", label: "Linen Natural", description: "LIN-01", href: "/en/stock", icon: "package" },
      ],
    },
  ]);
  const add = await searchPlatform(screen, "add job");
  expect(add[0]).toEqual({
    key: "action",
    label: "Actions",
    results: [{ key: "action-job-add", label: "Add Job", href: "/en/job", icon: "plus" }],
  });
});

test("respects permissions: what the account can't read is left out (refused reads find nothing), actions it can't do too", async () => {
  const screen = createFixtureScreen({
    results: { "job-list": RESULTS["job-list"] },
    denied: ["job:create", "lead:create", "client:create", "appointment:create", "supplier-order:create"],
  });
  expect(await searchPlatform(screen, "add")).toEqual([]);
  // The client's name can't be read: the job shows without it.
  const jobs = await searchPlatform(screen, "sofa");
  expect(jobs[0]!.results[0]!.description).toBe("Sofa Upholstery");
  // Nothing typed (spaces): nothing searched.
  expect(await searchPlatform(screen, "   ")).toEqual([]);
});

test("the suggestions: the actions this account may do, before anything is typed", async () => {
  const all = await platformSearchSuggestions(createFixtureScreen({ locale: "pt" }));
  expect(all[0]!.label).toBe("Ações");
  expect(all[0]!.results.map((result) => result.label)).toEqual([
    "Adicionar Trabalho",
    "Adicionar Pedido",
    "Adicionar Cliente",
    "Marcar Visita",
    "Encomendar Material",
    "Registar Chegada",
    "Tarefas de Hoje",
  ]);
  const worker = await platformSearchSuggestions(
    createFixtureScreen({
      denied: ["job:create", "lead:create", "client:create", "appointment:create", "supplier-order:create"],
    }),
  );
  expect(worker[0]!.results.map((result) => result.label)).toEqual(["Record Arrival", "Today's Tasks"]);
  expect(
    await platformSearchSuggestions(
      createFixtureScreen({
        denied: [
          "job:create",
          "lead:create",
          "client:create",
          "appointment:create",
          "supplier-order:create",
          "stock-arrival:create",
          "assigned-task:read",
        ],
      }),
    ),
  ).toEqual([]);
});

test("at most five of each, even from a read that answers more", async () => {
  const many = Array.from({ length: 9 }, (_, index) => ({
    id: `j${index}`,
    number: `2027/${index}`,
    title: "Chair",
    clientPartyId: "ana",
    state: "draft",
  }));
  const screen = createFixtureScreen({ results: { ...RESULTS, "job-list": page(many) } });
  const groups = await searchPlatform(screen, "chair");
  expect(groups.find((one) => one.key === "job")!.results).toHaveLength(5);
});
