"use client";

import { useEffect, useRef, useState } from "react";
import type { Filters } from "@/lib/calendar";
import { groups, type Group } from "@/lib/genres";
import { families, type Family } from "@/lib/platforms";
import { Cover } from "./cover";

type Props = { filters: Filters; change: (next: Partial<Filters>) => void; genres: [Group, number][]; summary: string };

export function FilterBar({ filters, change, genres, summary }: Props) {
  const toggle = (group: Group) =>
    change({ genres: filters.genres.includes(group) ? filters.genres.filter((g) => g !== group) : [...filters.genres, group] });
  const active = filters.query || filters.platform || filters.genres.length || filters.newOnly;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <SearchBox key={filters.query ? "filled" : "empty"} query={filters.query} onSearch={(query) => change({ query })} />
        <fieldset className="tabs">
          <legend className="sr-only">Platform</legend>
          {([[null, "All"], ...Object.entries(families)] as [Family | null, string][]).map(([family, label]) => (
            <label key={label}>
              <input type="radio" name="platform" className="sr-only" checked={filters.platform === family} onChange={() => change({ platform: family })} />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="switch">
          <input type="checkbox" role="switch" checked={filters.newOnly} onChange={(event) => change({ newOnly: event.target.checked })} />
          New games only
        </label>
      </div>

      <fieldset className="chips">
        <legend className="sr-only">Genres</legend>
        {genres.map(([group, count]) => (
          <label key={group} className="chip tinted">
            <input type="checkbox" className="sr-only" checked={filters.genres.includes(group)} onChange={() => toggle(group)} />
            <Cover name={group} group={group} shape="square" className="size-7 rounded-md" />
            {groups[group]} <small>{count}</small>
          </label>
        ))}
      </fieldset>

      <p className="mt-4 flex min-h-8 items-center gap-4 text-soft" role="status">
        {active ? summary : null}
        {active && (
          <button type="button" className="link" onClick={() => change({ query: "", platform: null, genres: [], newOnly: false })}>
            Clear
          </button>
        )}
      </p>
    </div>
  );
}

function SearchBox({ query, onSearch }: { query: string; onSearch: (query: string) => void }) {
  const [text, setText] = useState(query);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(onSearch);
  useEffect(() => {
    latest.current = onSearch;
  });

  // Wait for a pause in typing before searching
  useEffect(() => {
    if (text === query) return;
    const timer = setTimeout(() => latest.current(text), 160);
    return () => clearTimeout(timer);
  }, [text, query]);

  // "/" jumps to the search box, as on many sites
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || typing) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="search">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      <input ref={input} type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Search games, genres, studios" aria-label="Search games, genres and studios" aria-keyshortcuts="/" autoComplete="off" spellCheck={false} enterKeyHint="search" />
      <kbd aria-hidden="true">/</kbd>
    </div>
  );
}
