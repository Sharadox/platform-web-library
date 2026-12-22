"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { FilterBar } from "@sharadox/interface-web-library/filter-bar";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { readThrough } from "@sharadox/platform-web-library/job-read";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { JobListFilterProperties, JobListFilterValue } from "@sharadox/platform-web-library/job-list-filter/type";

/** How long after the last key the search runs. */
const SEARCH_WAIT_MILLISECONDS = 300;

const NO_FILTER: JobListFilterValue = { search: "", clientPartyIds: [], deadline: false, priority: false };
const FilterContext = createContext<JobListFilterValue>(NO_FILTER);

/**
 * The job list's filter as its sections read it (no filter outside a `JobListFilter`).
 *
 * @example
 * const { search, clientPartyIds } = useJobListFilter();
 */
export function useJobListFilter(): JobListFilterValue {
  return useContext(FilterContext);
}

/**
 * The job list's search and filters above its sections: a search by number, title or client (the clients whose names
 * or emails match, through `party-list`), run a moment after the last key, and the chips With a Deadline and With a
 * Priority; every section below reads them (`useJobListFilter`). `add` sits beside them (Add Job).
 *
 * @example
 * <JobListFilter locale="en" perform={perform} add={<JobAdd … />}>{sections}</JobListFilter>
 */
export function JobListFilter({ locale, perform, add, children }: JobListFilterProperties) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [clients, setClients] = useState<{ search: string; ids: string[] }>({ search: "", ids: [] });
  const [chips, setChips] = useState<string[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), SEARCH_WAIT_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typed]);
  useEffect(() => {
    if (search === "") return;
    let live = true;
    readThrough(perform)<Page<{ id: string }>>("party-list", { role: "client", search, limit: 5 })
      .then(
        (page) => page.items.map((party) => party.id),
        () => [],
      )
      .then((ids) => live && setClients({ search, ids }));
    return () => {
      live = false;
    };
  }, [perform, search]);
  const value = useMemo<JobListFilterValue>(
    () => ({
      // The sections search once the clients matching the search are known (so they search once), keeping the last
      // search meanwhile; an emptied search shows every job at once.
      search: search === "" ? "" : clients.search,
      clientPartyIds: search === "" ? [] : clients.ids,
      deadline: chips.includes("deadline"),
      priority: chips.includes("priority"),
    }),
    [clients, search, chips],
  );
  return (
    <FilterContext.Provider value={value}>
      <div className={styles.bar}>
        <FilterBar
          className={styles.filters}
          words={{
            search: say(JOB_WORDS.list.search, locale),
            searchPlaceholder: say(JOB_WORDS.list.searchPlaceholder, locale),
            searchClear: say(JOB_WORDS.list.searchClear, locale),
            filters: say(JOB_WORDS.list.filters, locale),
            filtersClear: say(JOB_WORDS.list.filtersClear, locale),
          }}
          search={typed}
          onSearchChange={setTyped}
          chips={[
            { value: "deadline", label: say(JOB_WORDS.list.withDeadline, locale) },
            { value: "priority", label: say(JOB_WORDS.list.withPriority, locale) },
          ]}
          selected={chips}
          onSelectedChange={setChips}
        />
        {add}
      </div>
      {children}
    </FilterContext.Provider>
  );
}
