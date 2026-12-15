"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { filterEntries, groupByMonth, tint, upcoming, type CalendarGame, type Entry, type Month } from "@/lib/calendar";
import { genreGroups, groups, type Group } from "@/lib/genres";
import { countdown, daysBetween, formatDay, formatMonth, formatWeekday, formatWhen, precision } from "@/lib/when";
import { FilterBar } from "./filter-bar";
import { GameCard } from "./game-card";
import { Horizon, NIGHT } from "./horizon";
import { useToday } from "./use-client-value";
import { useFilters } from "./use-filters";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function Calendar({ games, builtOn }: { games: CalendarGame[]; builtOn: string }) {
  const today = useToday(builtOn);
  const [filters, change] = useFilters();
  const settled = useDeferredValue(filters); // keeps typing smooth while the list catches up

  const entries = useMemo(() => upcoming(games, today), [games, today]);
  const everything = useMemo(() => split(entries), [entries]);
  const shown = useMemo(() => filterEntries(entries, settled), [entries, settled]);
  const { dated, undated } = useMemo(() => split(shown), [shown]);
  const { months, undated: later } = useMemo(() => groupByMonth(shown), [shown]);

  // Each genre's count ignores the other chosen genres, so it says what picking it would add
  const genres = useMemo(() => {
    const counts = new Map<Group, number>();
    for (const { game } of filterEntries(entries, { ...settled, genres: [] }))
      for (const group of genreGroups(game.genres)) counts.set(group, (counts.get(group) ?? 0) + 1);
    return (Object.keys(groups) as Group[]).map((group): [Group, number] => [group, counts.get(group) ?? 0]);
  }, [entries, settled]);

  return (
    <>
      <a href="#calendar" className="skip">Skip to the games</a>
      <div className="headline">
        <div>
          <h1>The year ahead in&nbsp;games</h1>
        </div>
      </div>
      <Horizon today={today} dated={everything.dated} undated={everything.undated} shownDated={dated} shownUndated={undated} />
      <FilterBar filters={filters} change={change} genres={genres} summary={`${plural(dated.length, "game")} with a date, ${undated.length} without`} />

      <div id="calendar" className="mx-auto max-w-7xl scroll-mt-28 px-4 sm:px-6">
        {months.map((month) => <MonthSection key={month.id} month={month} today={today} />)}
        {later.length > 0 && <Later entries={later} today={today} />}
        {shown.length === 0 && (
          <div className="py-24 text-center">
            <p className="text-2xl font-semibold">No games match</p>
            <p className="mt-2 text-soft">Try fewer filters, or check the spelling.</p>
          </div>
        )}
      </div>
    </>
  );
}

const split = (entries: Entry[]) => ({
  dated: entries.filter(({ release }) => precision(release.when) === "day"),
  undated: entries.filter(({ release }) => precision(release.when) !== "day"),
});

function MonthSection({ month, today }: { month: Month; today: string }) {
  return (
    <section id={`m-${month.id}`} data-day={month.days[0]?.day} aria-labelledby={`h-${month.id}`} className="month tinted" style={tint(month.id)}>
      <h2 id={`h-${month.id}`}>
        {formatMonth(`${month.id}-01`)} <small>{plural(month.count, "game")}</small>
      </h2>
      {month.days.map(({ day, entries }) => (
        <section key={day} id={`d-${day}`} data-day={day} aria-label={formatDay(day)} className="day">
          <h3>
            <b>{Number(day.slice(8))}</b>
            <span>{formatWeekday(day)}</span>
            <span className="text-soft">{countdown(daysBetween(today, day))}</span>
          </h3>
          <ul className="cards">
            {entries.map((entry) => <GameCard key={entry.key} entry={entry} today={today} />)}
          </ul>
        </section>
      ))}
      {month.sometime.length > 0 && (
        <section aria-label={`${formatMonth(`${month.id}-01`)}, no day yet`} className="day">
          <h3><b className="vague">No day yet</b></h3>
          <ul className="cards">
            {month.sometime.map((entry) => <GameCard key={entry.key} entry={entry} today={today} />)}
          </ul>
        </section>
      )}
    </section>
  );
}

/** Games that have a rough window at best, soonest first */
function Later({ entries, today }: { entries: Entry[]; today: string }) {
  const windows = Map.groupBy(entries, ({ release }) => (release.when.slice(0, 4) >= "2028" ? release.when.slice(0, 4) : release.when));
  return (
    <section id="no-date" data-day={NIGHT} aria-labelledby="h-no-date" className="month tinted" style={tint("")}>
      <h2 id="h-no-date">
        No date yet <small>{plural(entries.length, "game")}</small>
      </h2>
      {[...windows].map(([when, own]) => <Window key={when} when={when} entries={own} today={today} />)}
    </section>
  );
}

const FIRST = 12;

function Window({ when, entries, today }: { when: string; entries: Entry[]; today: string }) {
  const [all, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const sorted = useMemo(() => [...entries].sort((a, b) => b.game.views - a.game.views), [entries]);
  const showAll = () => {
    flushSync(() => setAll(true));
    // The button is gone now, so the keyboard carries on from the first game it revealed
    list.current?.children[FIRST]?.querySelector<HTMLElement>(".card-title")?.focus({ preventScroll: true });
  };
  const label = when === "" ? "No year yet" : precision(when) === "year" ? when : formatWhen(when);
  return (
    <section aria-label={label} className="day">
      <h3>
        <b className="vague">{label}</b>
        <span className="text-soft">{plural(entries.length, "game")}</span>
      </h3>
      <div>
        <ul ref={list} className="cards">
          {(all ? sorted : sorted.slice(0, FIRST)).map((entry) => <GameCard key={entry.key} entry={entry} today={today} />)}
        </ul>
        {!all && sorted.length > FIRST && (
          <button type="button" className="button-quiet mt-3" onClick={showAll}>
            Show {sorted.length - FIRST} more
          </button>
        )}
      </div>
    </section>
  );
}
