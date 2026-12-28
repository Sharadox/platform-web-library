import { expect, test, vi } from "vitest";
import { testLeadView } from "@sharadox/lead-web-library/lead-test-view";
import { nameLeads } from "@sharadox/platform-web-library/lead-view-read";

test("each lead with its Party's name, each Party read once; a lead without one, or unreadable, has none", async () => {
  const first = testLeadView({
    id: "0193f0a0-0000-7000-8000-000000000101",
    partyId: "0193f0a0-0000-7000-8000-0000000000a1",
  });
  const second = testLeadView({
    id: "0193f0a0-0000-7000-8000-000000000102",
    partyId: "0193f0a0-0000-7000-8000-0000000000a1",
  });
  const third = testLeadView({ id: "0193f0a0-0000-7000-8000-000000000103", partyId: null });
  const fourth = testLeadView({
    id: "0193f0a0-0000-7000-8000-000000000104",
    partyId: "0193f0a0-0000-7000-8000-0000000000a2",
  });
  const readName = vi.fn(async (partyId: string) => (partyId.endsWith("a1") ? "Maria Fernandes" : null));
  const named = await nameLeads({ items: [first, second, third, fourth], nextCursor: "next" }, readName);
  expect(named.nextCursor).toBe("next");
  expect(named.items.map((lead) => lead.partyName)).toEqual(["Maria Fernandes", "Maria Fernandes", null, null]);
  expect(readName).toHaveBeenCalledTimes(2);
});

// The booking form writes its lines in Portuguese: the English screens showed "Nome:", "Pedidos:", "Língua: en".
test("in a locale, each lead's text has the booking form's labels in the screen's language", async () => {
  const lead = testLeadView({ partyId: null, messageText: "Nome: Ana Silva\nPedidos: Estofos\nLíngua: en" });
  const named = await nameLeads({ items: [lead], nextCursor: null }, vi.fn(), "en");
  expect(named.items[0]!.messageText).toBe("Name: Ana Silva\nRequests: Estofos\nLanguage: English");
});
