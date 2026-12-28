"use client";
import { Fragment, use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { readThrough } from "@sharadox/platform-web-library/job-read";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { resultOf } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { JobAddProperties } from "@sharadox/platform-web-library/job-add/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** A client to choose. */
interface ClientChoice {
  id: string;
  name: string;
  email: string | null;
}

/**
 * An email with places it may break at on a narrow screen: after "+" and "@", and before each ".", so it never breaks
 * mid-word unless a part alone is wider than the line.
 */
const emailBreaks = (email: string) =>
  email.split(/(?<=[@+])|(?=\.)/).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));

/** How long after the last key the clients are searched. */
const SEARCH_WAIT_MILLISECONDS = 300;

/**
 * Add Job before the account's rights are known: the same button, disabled.
 *
 * @example
 * <Suspense fallback={<JobAddFallback locale="en" />}><JobAdd … /></Suspense>
 */
export function JobAddFallback({ locale }: { locale: PlatformLocale }) {
  return (
    <Button look="primary" icon="plus" disabled>
      {say(JOB_WORDS.add.add, locale)}
    </Button>
  );
}

/**
 * Add Job: a dialog to choose the client (searched by name or email, `party-list`) and type the job's title, then
 * `job-create`, and the new job's page opens. Disabled for an account that may not create jobs.
 *
 * @example
 * <JobAdd locale="en" perform={perform} allowed={screen.may("job", "create")} />
 */
export function JobAdd({ locale, perform, allowed }: JobAddProperties) {
  const may = use(allowed);
  const router = useRouter();
  const run = useJobAction(locale);
  const read = useMemo(() => readThrough(perform), [perform]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [clients, setClients] = useState<ClientChoice[] | null>(null);
  const [chosen, setChosen] = useState<ClientChoice | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<{ client?: string; title?: string }>({});
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!open) return;
    let live = true;
    const timer = setTimeout(() => {
      read<Page<ClientChoice>>("party-list", {
        role: "client",
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
      }).then(
        (page) => live && setClients(page.items),
        () => live && setClients([]),
      );
    }, SEARCH_WAIT_MILLISECONDS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [open, read, search]);
  const create = async () => {
    const wrong = {
      ...(chosen ? {} : { client: say(JOB_WORDS.add.chooseClient, locale) }),
      ...(title.trim() ? {} : { title: say(JOB_WORDS.add.typeTitle, locale) }),
    };
    setError(wrong);
    if (wrong.client || wrong.title) return;
    setPending(true);
    let jobId: string | undefined;
    const done = await run(
      async () => {
        const answer = await perform("job-create", { clientPartyId: chosen!.id, title: title.trim() });
        jobId = resultOf<{ jobId: string }>(answer)?.jobId;
        return answer;
      },
      say(JOB_WORDS.add.created, locale),
    );
    setPending(false);
    if (!done) return;
    setOpen(false);
    router.push(`/${locale}/job/${jobId!}`);
  };
  return (
    <>
      <Button look="primary" icon="plus" disabled={!may} onClick={() => setOpen(true)}>
        {say(JOB_WORDS.add.add, locale)}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={say(JOB_WORDS.add.title, locale)}
        closeLabel={say(JOB_WORDS.common.close, locale)}
      >
        <div className={styles.form}>
          <TextField
            label={say(JOB_WORDS.add.clientSearch, locale)}
            placeholder={say(JOB_WORDS.add.clientSearchPlaceholder, locale)}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            error={error.client ?? null}
          />
          <div role="group" aria-label={say(JOB_WORDS.add.client, locale)} className={styles.clients}>
            {clients?.length === 0 && <p className={styles.soft}>{say(JOB_WORDS.add.noClients, locale)}</p>}
            {clients?.map((client) => (
              <Button
                key={client.id}
                className={styles.client}
                look={chosen?.id === client.id ? "primary" : "secondary"}
                aria-pressed={chosen?.id === client.id}
                {...(client.email ? { "aria-label": `${client.name} · ${client.email}` } : {})}
                {...(chosen?.id === client.id ? { icon: "check" as const } : {})}
                onClick={() => setChosen(client)}
              >
                <span className={styles.choice}>
                  <span className={styles.name} data-client-part="name">
                    {client.name}
                  </span>
                  {client.email && (
                    <span className={styles.email} data-client-part="email">
                      {emailBreaks(client.email)}
                    </span>
                  )}
                </span>
              </Button>
            ))}
          </div>
          <TextField
            label={say(JOB_WORDS.add.jobTitle, locale)}
            hint={say(JOB_WORDS.add.jobTitleHint, locale)}
            value={title}
            maxLength={400}
            onChange={(event) => setTitle(event.target.value)}
            error={error.title ?? null}
          />
          <div className={styles.buttons}>
            <Button look="secondary" onClick={() => setOpen(false)}>
              {say(JOB_WORDS.common.cancel, locale)}
            </Button>
            <Button
              look="primary"
              pending={pending}
              pendingLabel={say(JOB_WORDS.add.creating, locale)}
              onClick={() => void create()}
            >
              {say(JOB_WORDS.add.create, locale)}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
