"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { useToast } from "@sharadox/interface-web-library/toast";
import { panelWords } from "@sharadox/platform-web-library/configuration-save";
import styles from "./index.module.scss";
import type { ConfigurationAddProperties } from "@sharadox/platform-web-library/configuration-add/type";

/**
 * An Add for one of the Configuration area's lists, like every other area's: a button in its page section's heading
 * row (interface-web-library's `SectionAction`), opening its form in a card under the heading, before the list. Save
 * adds, then a notification says so and the form closes; a refusal shows on its field (`refusalField`) or under the
 * form, and in a notification, the form kept as typed. Cancel closes it.
 *
 * @example
 * <ConfigurationAdd locale="en" label="Add Staff Member" note="…" fields={() => <TextField name="name" … />} onSave={save} />
 */
export function ConfigurationAdd({ locale, label, note, fields, refusalField, onSave }: ConfigurationAddProperties) {
  const words = panelWords(locale);
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<{ field: string | null; text: string } | null>(null);
  const close = () => {
    setOpen(false);
    setRefusal(null);
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    const refused = await onSave(new FormData(event.currentTarget));
    setPending(false);
    if (refused) {
      setRefusal({ field: refusalField?.(refused) ?? null, text: refused });
      notify(refused, "error");
      return;
    }
    close();
    notify(words.saved);
  };
  return (
    <>
      <SectionAction>
        {!open && (
          <Button look="secondary" icon="plus" onClick={() => setOpen(true)}>
            {label}
          </Button>
        )}
      </SectionAction>
      {open && (
        <Card title={label} description={note}>
          <form className={styles.form} onSubmit={(event) => void submit(event)}>
            {fields((field) => (refusal?.field === field ? refusal.text : null))}
            {refusal && refusal.field === null && (
              <p role="alert" className={styles.error}>
                {refusal.text}
              </p>
            )}
            <div className={styles.buttons}>
              <Button type="button" look="plain" onClick={close}>
                {words.cancel}
              </Button>
              <Button type="submit" look="primary" pending={pending} pendingLabel={words.saving}>
                {words.save}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
