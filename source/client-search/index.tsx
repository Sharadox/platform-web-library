"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { CLIENT_WORDS } from "@sharadox/platform-web-library/client-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ClientSearchProperties } from "@sharadox/platform-web-library/client-search/type";

/**
 * The Clients area's search (a name, an email or a tax number): it narrows every list on the page through the
 * address's `?search=`, so the page's lists are read again on the server without a reload; Clear shows everyone.
 *
 * @example
 * <ClientSearch locale="en" search={search} />
 */
export function ClientSearch({ locale, search = "" }: ClientSearchProperties) {
  const router = useRouter();
  const path = usePathname();
  const [value, setValue] = useState(search);
  const go = (wanted: string) => {
    const query = new URLSearchParams(wanted.trim() ? { search: wanted.trim() } : {}).toString();
    router.push(query ? `${path}?${query}` : path);
  };
  return (
    <form
      role="search"
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        go(value);
      }}
    >
      <div className={styles.field}>
        <TextField
          type="search"
          name="search"
          label={say(CLIENT_WORDS.search.label, locale)}
          hint={say(CLIENT_WORDS.search.hint, locale)}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      <Button type="submit" look="primary">
        {say(CLIENT_WORDS.search.label, locale)}
      </Button>
      {search && (
        <Button
          type="button"
          look="secondary"
          onClick={() => {
            setValue("");
            go("");
          }}
        >
          {say(CLIENT_WORDS.search.clear, locale)}
        </Button>
      )}
    </form>
  );
}
