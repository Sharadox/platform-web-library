"use client";
import { use } from "react";
import { useRouter } from "next/navigation";
import { LeadAdd } from "@sharadox/lead-web-library/lead-add";
import { leadScreenWords } from "@sharadox/platform-web-library/lead-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { LeadAddViewProperties } from "@sharadox/platform-web-library/lead-add-view/type";

/**
 * The Leads area's Add Lead, before its lists: lead-web-library's `LeadAdd` (the message), making a lead by hand
 * (`lead-create` with the source `manual`), the page read again once made. Only for an account that may add leads.
 * No item types to choose from yet: no operation gives their ids.
 *
 * @example
 * <LeadAddView locale="en" allowed={screen.may("lead", "create")} perform={perform} />
 */
export function LeadAddView({ locale, allowed, perform }: LeadAddViewProperties) {
  const router = useRouter();
  if (!use(allowed)) return null;
  return (
    <LeadAdd
      locale={locale}
      words={leadScreenWords(locale)}
      itemTypes={[]}
      create={async ({ messageText, itemTypeIds }) => {
        const answer = await toScreenAnswer(perform("lead-create", { source: "manual", messageText, itemTypeIds }));
        if (answer === null) router.refresh();
        return answer;
      }}
    />
  );
}
