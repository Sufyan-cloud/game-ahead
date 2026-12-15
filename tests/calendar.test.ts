import { describe, expect, it } from "vitest";
import { filterEntries, groupByMonth, nextRelease, readFilters, tint, upcoming, writeFilters, type CalendarGame, type Filters } from "../lib/calendar.ts";
import { along, outline, pickFlags, ridge, SAMPLES, timeline, weekAround } from "../lib/horizon.ts";
import { calendarFile } from "../lib/ics.ts";
import { findSimilar } from "../lib/similar.ts";
import type { Game } from "../lib/types.ts";

const today = "2026-12-15";
const game = (title: string, releases: [when: string, platforms?: string[], kind?: "port" | "new"][], rest: Partial<CalendarGame> = {}): CalendarGame => ({
  id: title.toLowerCase().replaceAll(" ", "-"), title, genres: ["Action"], studios: [], views: 0,
  releases: releases.map(([when, platforms = ["PC"], kind]) => ({ when, platforms, kind })), ...rest,
});
const none: Filters = { query: "", platform: null, genres: [], newOnly: false };

describe("what's coming up", () => {
  it("leaves out games that are already out, and keeps today's", () => {
    expect(upcoming([game("Out", [["2026-12-14"]]), game("Now", [["2026-12-15"]])], today).map((e) => e.game.title)).toEqual(["Now"]);
  });

  it("shows each dated release, and marks the first as the next one", () => {
    const entries = upcoming([game("Twice", [["2026-11-01"], ["2027-03-04"], ["2027-05-01", ["Switch 2"], "port"], ["2027"]])], today);
    expect(entries.map(({ release, next }) => [release.when, next])).toEqual([["2027-03-04", true], ["2027-05-01", false]]);
  });

  it("prefers an exact date to a vague one that ends sooner", () => {
    expect(nextRelease([{ when: "2026" }, { when: "2027-03-04" }], today)?.when).toBe("2027-03-04");
    expect(nextRelease([{ when: "2026" }, { when: "2027" }], today)?.when).toBe("2026");
  });

  it("puts the most-read game first on a shared day", () => {
    const entries = upcoming([game("Small", [["2027-03-04"]]), game("Big", [["2027-03-04"]], { views: 900 })], today);
    const { months, undated } = groupByMonth([...entries, ...upcoming([game("Vague", [["2027-Q1"]]), game("March", [["2027-03"]])], today)]);
    expect(months).toHaveLength(1);
    expect(months[0].days[0].entries.map((e) => e.game.title)).toEqual(["Big", "Small"]);
    expect([months[0].count, months[0].sometime.length, undated.length]).toEqual([3, 1, 1]);
  });
});

describe("finding games", () => {
  const entries = upcoming([
    game("Resident Evil Veronica", [["2027-Q3/Q4", ["PS5"], "new"]], { genres: ["Survival horror"], studios: ["Capcom"] }),
    game("Pokémon Winds", [["2027", ["Switch 2"]]], { genres: ["RPG"], studios: ["Game Freak"] }),
    game("Old Favourite", [["2027-03-04", ["PC"], "port"]], { genres: ["Platformer"] }),
  ], today);
  const find = (filters: Partial<Filters>) => filterEntries(entries, { ...none, ...filters }).map((e) => e.game.title);

  it("understands the search from the original user flow", () => expect(find({ query: "Horror Games" })).toEqual(["Resident Evil Veronica"]));
  it("finds a studio", () => expect(find({ query: "capcom" })).toEqual(["Resident Evil Veronica"]));
  it("doesn't mind missing accents", () => expect(find({ query: "pokemon" })).toEqual(["Pokémon Winds"]));
  it("needs every word to match", () => expect(find({ query: "pokemon horror" })).toEqual([]));
  it("finds by platform and month too", () => {
    expect(find({ query: "nintendo" })).toEqual(["Pokémon Winds"]);
    expect(find({ query: "march" })).toEqual(["Old Favourite"]);
  });
  it("combines the filters", () => {
    expect(find({ platform: "nintendo" })).toEqual(["Pokémon Winds"]);
    expect(find({ genres: ["horror", "platformer"] })).toEqual(["Old Favourite", "Resident Evil Veronica"]);
    expect(find({ genres: ["platformer"], newOnly: true })).toEqual([]);
  });

  it("keeps the filters in the address", () => {
    const filters: Filters = { query: "dark souls", platform: "pc", genres: ["rpg", "horror"], newOnly: true };
    expect(writeFilters(filters)).toBe("?q=dark+souls&platform=pc&genre=rpg,horror&new=1");
    expect(readFilters(writeFilters(filters))).toEqual(filters);
    expect(writeFilters(none)).toBe("");
    expect(readFilters("?platform=toaster&genre=nope,rpg")).toEqual({ ...none, genres: ["rpg"] });
  });
});

describe("the landscape", () => {
  const line = timeline(today);

  it("covers twelve months from this one", () => {
    expect([line.start, line.end, line.months.length, line.days]).toEqual(["2026-12-01", "2027-11-30", 12, 365]);
    expect(along("2026-11-01", line)).toBe(0);
    expect(along("2030-01-01", line)).toBe(1);
  });

  it("is highest where most games come out", () => {
    const entries = upcoming([...Array(5)].map((_, i) => game(`March ${i}`, [["2027-03-04"]])).concat(game("June", [["2027-06-01"]])), today);
    const heights = ridge(entries, line);
    expect(heights).toHaveLength(SAMPLES + 1);
    expect(heights.indexOf(Math.max(...heights)) / SAMPLES).toBeCloseTo(along("2027-03-04", line), 1);
  });

  it("always draws the same number of points, so it can morph", () => {
    const count = (d: string) => d.split("L").length;
    expect(count(outline(ridge([], line), 0))).toBe(count(outline(Array(SAMPLES + 1).fill(3), 5)));
  });

  it("keeps flags apart and starts with the most-read games", () => {
    const entries = upcoming([game("First", [["2027-03-04"]], { views: 9000 }), game("Too close", [["2027-03-06"]], { views: 8000 }), game("Second", [["2027-05-06"]], { views: 7000 })], today);
    expect(pickFlags(entries, line, 5, 0.05).map((f) => f.entry.game.title)).toEqual(["First", "Second"]);
  });

  it("finds the week around a day, even when nothing comes out", () => {
    const entries = upcoming([game("Now", [["2026-12-15"]]), game("Before", [["2027-04-29"]]), game("After", [["2027-05-13"]])], today);
    const week = (day: string) => {
      const { from, to, games } = weekAround(day, entries, today);
      return [from, to, ...games.map((entry) => entry.game.title)];
    };
    expect(week("2027-05-02")).toEqual(["2027-04-29", "2027-05-05", "Before"]);
    expect(week("2027-05-06")).toEqual(["2027-05-03", "2027-05-09"]);
    // Games that are out have left the calendar, so the first week starts today
    expect(week("2026-12-01")).toEqual(["2026-12-15", "2026-12-21", "Now"]);
  });

  it("gives winter blue and leaves undated games grey", () => {
    expect([tint("2027-01-15"), tint("2027-07"), tint("2027-10-01")]).toEqual([{ "--hue": 250 }, { "--hue": 70 }, { "--hue": 340 }]);
    expect(tint("2027")).toHaveProperty("--chroma");
  });
});

describe("more like this", () => {
  const game = (id: string, genres: string[], views = 0, publishers: string[] = []) =>
    ({ id, title: id, genres, developers: [], publishers, releases: [{ when: "2027-03-01", platforms: ["PC"] }], article: { views } }) as unknown as Game;
  const others = ["Action", "RPG", "Puzzle", "Platformer"].flatMap((genre) => Array.from({ length: 10 }, (_, i) => game(`${genre}-${i}`, [genre])));
  const films = [game("basketball", ["Interactive film"], 500), game("film", ["Interactive film"])];
  const horror = Array.from({ length: 5 }, (_, i) => game(`horror-${i}`, ["Survival horror"], 1000 * 4 ** i));
  const hero = game("hero", ["Interactive film", "Survival horror"], 30_000);
  const ids = (target: Game, most = 4) => findSimilar([hero, ...films, ...horror, ...others], today)(target, most).map(({ id }) => id);

  it("suggests horror for a horror game, best known first", () => {
    expect(ids(hero)).toEqual(["horror-4", "horror-3", "horror-2", "horror-1"]);
  });

  it("never suggests the game itself, or games with nothing in common", () => {
    expect(ids(hero, 99)).not.toContain("hero");
    expect(ids(hero, 99).filter((id) => id.startsWith("Puzzle"))).toEqual([]);
  });
});

describe("calendar files", () => {
  const event = (when: string, title = String.raw`Kirby; and, the \World`) => ({ game: { id: "kirby", title }, release: { when, platforms: ["Switch 2"] } });

  it("writes an all-day event", () => {
    const file = calendarFile("Test", [event("2027-03-31"), event("2027")], today);
    expect(file).toContain("DTSTART;VALUE=DATE:20270331\r\nDTEND;VALUE=DATE:20270401\r\n");
    expect(file).toContain(String.raw`SUMMARY:Kirby\; and\, the \\World`);
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1); // a year isn't a day
  });

  it("keeps the same id when a date moves", () => {
    const id = (when: string) => calendarFile("Test", [event(when)], today).match(/UID:.*/)![0];
    expect(id("2027-03-04")).toBe(id("2027-06-01"));
  });

  it("folds long lines at 75 bytes without splitting a letter", () => {
    const title = "Pokémon é".repeat(20);
    const file = calendarFile("Test", [event("2027-03-04", title)], today);
    for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(file.replaceAll("\r\n ", "")).toContain(`SUMMARY:${title}\r\n`);
  });
});
