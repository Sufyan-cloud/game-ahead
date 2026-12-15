"use client";

import { useMemo, useSyncExternalStore } from "react";
import { readFilters, writeFilters, type Filters } from "@/lib/calendar";

const listeners = new Set<() => void>();
const tellEveryone = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/** The filters in the page's address. The ready-made HTML has none, and picks them up once it's running. */
export function useFilters(): [Filters, (change: Partial<Filters>) => void] {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const filters = useMemo(() => readFilters(search), [search]);
  const change = (next: Partial<Filters>) => {
    window.history.replaceState(null, "", `${window.location.pathname}${writeFilters({ ...filters, ...next })}`);
    tellEveryone();
  };
  return [filters, change];
}
