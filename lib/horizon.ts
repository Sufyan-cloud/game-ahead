import type { Entry } from "./calendar.ts";
import { hash, seeded } from "./random.ts";
import { addDays, daysBetween, precision, span } from "./when.ts";

/** Twelve whole months, starting with the one we're in */
export type Timeline = { start: string; end: string; days: number; months: string[] };

export function timeline(today: string): Timeline {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  const months = Array.from({ length: 13 }, (_, i) => {
    const m = month - 1 + i;
    return `${year + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  });
  const [start, after] = [`${months[0]}-01`, `${months[12]}-01`];
  return { start, end: addDays(after, -1), days: daysBetween(start, after), months: months.slice(0, 12) };
}

/** How far along the timeline a day is, from 0 to 1 */
export const along = (day: string, { start, days }: Timeline) =>
  Math.min(1, Math.max(0, (daysBetween(start, day) + 0.5) / days));

export const SAMPLES = 144;

/**
 * Games per week across the timeline, smoothed into a ridge line: each release is spread over a few
 * days either side, so a busy week makes a peak instead of a spike.
 */
export function ridge(entries: Entry[], line: Timeline): number[] {
  const perDay = new Array<number>(line.days).fill(0);
  for (const { release } of entries) {
    const day = precision(release.when) === "day" ? daysBetween(line.start, release.when) : -1;
    if (day >= 0 && day < line.days) perDay[day]++;
  }
  const spread = 2.3;
  return Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const at = (i / SAMPLES) * (line.days - 1);
    let height = 0;
    for (let day = Math.max(0, Math.floor(at - 9)); day <= Math.min(line.days - 1, at + 9); day++) {
      if (perDay[day]) height += perDay[day] * Math.exp(-((day - at) ** 2) / (2 * spread ** 2));
    }
    return (height * 7) / (spread * Math.sqrt(2 * Math.PI));
  });
}

/** Height of the ridge at a point, as a share of its highest peak */
export const heightAt = (heights: number[], at: number, peak: number) =>
  peak ? (heights[Math.round(at * SAMPLES)] ?? 0) / peak : 0;

/** An outline for a 1000 × 100 drawing. It always has the same number of points, so CSS can morph it. */
export function outline(heights: number[], peak: number): string {
  const tops = heights.map((h, i) => `L${((i / SAMPLES) * 1000).toFixed(1)},${(100 - (peak ? h / peak : 0) * 97 - 1).toFixed(1)}`);
  return `M0,101 ${tops.join(" ")} L1000,101 Z`;
}

/** The seven days around a day, and what comes out in them. Games that are out have left the calendar, so a week never starts before today. */
export function weekAround(day: string, entries: Entry[], today: string) {
  const early = addDays(day, -3);
  const from = early < today ? today : early;
  const to = addDays(from, 6);
  return { from, to, games: entries.filter(({ release }) => release.when >= from && release.when <= to) };
}

export type Flag = { entry: Entry; at: number };

/** The most-read games, far enough apart for their names to fit. Nobody needs a flag for an obscure one. */
export function pickFlags(entries: Entry[], line: Timeline, most: number, gap: number): Flag[] {
  const picked: Flag[] = [];
  for (const entry of [...entries].sort((a, b) => b.game.views - a.game.views)) {
    if (picked.length === most || entry.game.views < 3000) break;
    if (precision(entry.release.when) !== "day" || entry.release.when > line.end) continue;
    const at = along(entry.release.when, line);
    if (at > 0.5 && picked.some((flag) => flag.at > 0.5)) continue; // the title is up there
    if (picked.every((flag) => Math.abs(flag.at - at) >= gap)) picked.push({ entry, at });
  }
  return picked.sort((a, b) => a.at - b.at);
}

export type Star = { entry: Entry; x: number; y: number; size: number };

/**
 * Games without a date, scattered over the part of the sky where they could land: "second half of
 * 2027" stays on the right. The more a game is being read about, the bigger its star.
 */
export function scatter(entries: Entry[], line: Timeline): Star[] {
  return entries.map((entry) => {
    const random = seeded(hash(entry.game.id));
    const window = span(entry.release.when);
    const [from, to] = window && window.start <= line.end ? [along(window.start, line), along(window.end, line)] : [0, 1];
    return {
      entry,
      x: from + random() * Math.max(0.02, to - from),
      y: 0.02 + random() ** 0.85 * 0.9,
      size: 0.75 + Math.min(1.9, Math.log10(1 + entry.game.views / 1500) * 1.25),
    };
  });
}
