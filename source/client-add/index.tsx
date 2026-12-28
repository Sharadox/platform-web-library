"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { PartyForm } from "@sharadox/party-web-library/party-form";
import { CLIENT_WORDS } from "@sharadox/platform-web-library/client-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { PartyKind, PartyRole } from "@sharadox/party-web-library/party/type";
import type { ClientAddProperties } from "@sharadox/platform-web-library/client-add/type";

/** The Kind each Add form starts with: a supplier is mostly a company; a client or a referrer is chosen each time. */
const DEFAULT_KINDS: Record<PartyRole, PartyKind | null> = { client: null, supplier: "company", referrer: null };

/**
 * The Clients area's Add buttons, before its lists: Add Client, Add Supplier and Add Referrer, each only for an
 * account that may add that role, each opening party-web-library's `PartyForm` with only its role ticked (more may
 * be ticked) and its Kind to choose (a supplier starts as a Company, a client or a referrer as none), creating
 * through `party-create`; once made, the dialog closes and the lists are read again in place.
 * No button for an account that may add none.
 *
 * @example
 * <ClientAdd locale="en" roles={Promise.resolve(["client", "supplier", "referrer"])} perform={perform} />
 */
export function ClientAdd({ locale, roles, perform }: ClientAddProperties) {
  const router = useRouter();
  const [open, setOpen] = useState<PartyRole | null>(null);
  const [shown, setShown] = useState<PartyRole>("client");
  const allowed = use(roles);
  if (allowed.length === 0) return null;
  return (
    <div className={styles.add}>
      {allowed.map((role, index) => (
        <Button
          key={role}
          type="button"
          look={index === 0 ? "primary" : "secondary"}
          icon="plus"
          onClick={() => {
            setShown(role);
            setOpen(role);
          }}
        >
          {say(CLIENT_WORDS.add[role], locale)}
        </Button>
      ))}
      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={say(CLIENT_WORDS.add[shown], locale)}
        closeLabel={say(CLIENT_WORDS.add.close, locale)}
      >
        <PartyForm
          key={shown}
          locale={locale}
          title={say(CLIENT_WORDS.add[shown], locale)}
          defaultRoles={[shown]}
          defaultKind={DEFAULT_KINDS[shown]}
          defaultCountryCode="PT"
          onCreate={async (input) => {
            const answer = await toScreenAnswer(perform("party-create", input));
            if (answer === null) {
              setOpen(null);
              router.refresh();
            }
            return answer;
          }}
        />
      </Dialog>
    </div>
  );
}
