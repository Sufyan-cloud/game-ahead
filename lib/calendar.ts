import { genreGroups, groups, type Group } from "./genres.ts";
import { families, familiesOf, type Family } from "./platforms.ts";
import { kinds, type Game, type Kind, type Release } from "./types.ts";
import { compareWhen, formatWhen, precision, span } from "./when.ts";

/** What the calendar needs to know about a game: a small part of what its own page shows */
export type CalendarGame = {
  id: string;
  title: string;
  genres: string[];
  /** Developers and publishers */
  studios: string[];
  /** People who read its Wikipedia article in the last 30 days; 0 if it doesn't have one */
  views: number;
  releases: Omit<Release, "source">[];
};

/** One release of one game. A game that comes to PC in March and Switch in May has two. */
export type Entry = {
  key: string;
  game: CalendarGame;
  release: CalendarGame["releases"][number];
  /** The game's next release, as opposed to a later one */
  next: boolean;
};

export const toCalendarGame = ({ id, title, genres, developers, publishers, article, releases }: Game): CalendarGame => ({
  id,
  title,
  genres,
  studios: [...new Set([...developers, ...publishers])],
  views: article?.views ?? 0,
  releases: releases.map(({ when, kind, platforms, region }) => ({ when, kind, platforms, region })),
});

const stillAhead = (when: string, today: string) => (span(when)?.end ?? "9999") >= today;

/** The release people are waiting for: the next exact date, or failing that the best estimate */
export function nextRelease<T extends { when: string }>(releases: T[], today: string): T | undefined {
  const ahead = releases.filter(({ when }) => stillAhead(when, today));
  return ahead.find(({ when }) => precision(when) === "day") ?? ahead[0];
}

/** Every release still to come, soonest first, and the most-read games first within a day */
export function upcoming(games: CalendarGame[], today: string): Entry[] {
  const entries = games.flatMap((game): Entry[] => {
    const next = nextRelease(game.releases, today);
    if (!next) return [];
    const days = game.releases.filter(({ when }) => precision(when) === "day" && when >= today);
    return (days.length ? days : [next]).map((release, i) => ({
      key: `${game.id}-${i}`, game, release, next: release === next,
    }));
  });
  return entries.sort(
    (a, b) => compareWhen(a.release.when, b.release.when) || b.game.views - a.game.views || a.game.title.localeCompare(b.game.title, "en"),
  );
}

export type Filters = {
  query: string;
  platform: Family | null;
  genres: Group[];
  /** Leave out games that already exist somewhere else */
  newOnly: boolean;
};

const oldGames: Kind[] = ["port", "remaster", "rerelease", "collection"];
export const isNew = ({ release }: Entry) => !release.kind || !oldGames.includes(release.kind);

const words = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// "horror games" should find horror, not games with "games" in their name
const filler = new Set(["game", "games", "upcoming", "the", "for", "on", "in", "and"]);

function searchable({ game, release }: Entry) {
  return words(
    [
      game.title, ...game.studios, ...game.genres, ...genreGroups(game.genres).map((g) => groups[g]),
      ...release.platforms, ...familiesOf(release.platforms).map((f) => families[f]),
      release.kind ? kinds[release.kind] : "", formatWhen(release.when),
    ].join(" "),
  );
}

/** Keeps the entries that fit every filter. All the words of a search have to match something. */
export function filterEntries(entries: Entry[], { query, platform, genres, newOnly }: Filters): Entry[] {
  const all = words(query);
  const meaningful = all.filter((word) => !filler.has(word));
  const wanted = meaningful.length ? meaningful : all;
  return entries.filter((entry) => {
    if (platform && !familiesOf(entry.release.platforms).includes(platform)) return false;
    if (newOnly && !isNew(entry)) return false;
    if (genres.length && !genreGroups(entry.game.genres).some((group) => genres.includes(group))) return false;
    if (!wanted.length) return true;
    const text = searchable(entry);
    return wanted.every((word) => text.some((candidate) => candidate.startsWith(word)));
  });
}

export function readFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  const platform = params.get("platform");
  return {
    query: params.get("q") ?? "",
    platform: platform && platform in families ? (platform as Family) : null,
    genres: (params.get("genre") ?? "").split(",").filter((g): g is Group => g in groups),
    newOnly: params.get("new") === "1",
  };
}

/** Filters live in the address, so a filtered calendar can be bookmarked or sent to a friend */
export function writeFilters({ query, platform, genres, newOnly }: Filters): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (platform) params.set("platform", platform);
  if (genres.length) params.set("genre", genres.join(","));
  if (newOnly) params.set("new", "1");
  const search = params.toString().replaceAll("%2C", ",");
  return search && `?${search}`;
}

export type Month = {
  /** "2027-03" */
  id: string;
  days: { day: string; entries: Entry[] }[];
  /** "March", with no day */
  sometime: Entry[];
  count: number;
};

/** Splits entries into months with their days, and everything without at least a month */
export function groupByMonth(entries: Entry[]): { months: Month[]; undated: Entry[] } {
  const months = new Map<string, Month>();
  const undated: Entry[] = [];
  for (const entry of entries) {
    const { when } = entry.release;
    const exact = precision(when);
    if (exact !== "day" && exact !== "month") {
      undated.push(entry);
      continue;
    }
    const id = when.slice(0, 7);
    const month = months.get(id) ?? { id, days: [], sometime: [], count: 0 };
    months.set(id, month);
    month.count++;
    if (exact === "month") month.sometime.push(entry);
    else if (month.days.at(-1)?.day === when) month.days.at(-1)!.entries.push(entry);
    else month.days.push({ day: when, entries: [entry] });
  }
  return { months: [...months.values()], undated };
}

/** Months sit 30° apart on the colour wheel: blue winters, green springs, golden summers, red autumns. */
export function tint(when: string): React.CSSProperties {
  const exact = precision(when);
  if (exact !== "day" && exact !== "month") return { "--hue": 230, "--chroma": 0.018 } as React.CSSProperties;
  const month = Number(when.slice(5, 7));
  return { "--hue": (250 - 30 * (month - 1) + 360) % 360 } as React.CSSProperties;
}
