"use client";
import { useRouter } from "next/navigation";
import { PartyDetailCard } from "@sharadox/party-web-library/party-detail-card";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { ClientDetailViewProperties } from "@sharadox/platform-web-library/client-detail-view/type";

/**
 * A party's Details on its page: party-web-library's `PartyDetailCard` (name, kind, roles, tax number, emails,
 * telephones, addresses, language; read-only with Edit, then Save and Cancel), saving through `party-update` and
 * reading the page again in place once saved.
 *
 * @example
 * <ClientDetailView locale="en" party={party} perform={perform} />
 */
export function ClientDetailView({ locale, party, perform }: ClientDetailViewProperties) {
  const router = useRouter();
  return (
    <PartyDetailCard
      locale={locale}
      party={party}
      defaultCountryCode="PT"
      onSave={async (update) => {
        const answer = await toScreenAnswer(perform("party-update", update));
        if (answer === null) router.refresh();
        return answer;
      }}
    />
  );
}
