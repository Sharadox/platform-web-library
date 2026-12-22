"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { PartyForm } from "@sharadox/party-web-library/party-form";
import { CLIENT_WORDS } from "@sharadox/platform-web-library/client-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import type { ClientAddProperties } from "@sharadox/platform-web-library/client-add/type";

/**
 * The Clients area's Add button, before its lists: a dialog with party-web-library's `PartyForm` (a client by
 * default; a supplier or a referrer by its roles), creating through `party-create`; once made, the dialog closes
 * and the lists are read again in place. No button for an account that may add none.
 *
 * @example
 * <ClientAdd locale="en" allowed={allowed} perform={perform} />
 */
export function ClientAdd({ locale, allowed, perform }: ClientAddProperties) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!use(allowed)) return null;
  return (
    <>
      <Button type="button" look="primary" icon="plus" onClick={() => setOpen(true)}>
        {say(CLIENT_WORDS.add.open, locale)}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={say(CLIENT_WORDS.add.title, locale)}
        closeLabel={say(CLIENT_WORDS.add.close, locale)}
      >
        <PartyForm
          locale={locale}
          title={say(CLIENT_WORDS.add.title, locale)}
          defaultRoles={["client"]}
          defaultCountryCode="PT"
          onCreate={async (input) => {
            const answer = await toScreenAnswer(perform("party-create", input));
            if (answer === null) {
              setOpen(false);
              router.refresh();
            }
            return answer;
          }}
        />
      </Dialog>
    </>
  );
}
