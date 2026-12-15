import { changeKind } from "../lib/changes.ts";
import type { Change, Game, Release } from "../lib/types.ts";
import { compareWhen, precision } from "../lib/when.ts";
import type { Row } from "./parse-list.ts";

const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const slug = (text: string) => plain(text).replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const union = (lists: string[][]) => [...new Set(lists.flat())];

/** Puts every release of the same game together: its early access, its console version, and so on. */
export function buildGames(rows: Row[]): (Game & { articleTitle?: string })[] {
  const byTitle = new Map<string, Row[]>();
  for (const row of rows) {
    const key = plain(row.title).replace(/[^\p{L}\p{N}]+/gu, "") || row.title;
    byTitle.set(key, [...(byTitle.get(key) ?? []), row]);
  }
  const taken = new Set<string>();
  return [...byTitle.values()].map((own) => {
    const releases = new Map<string, Release>();
    for (const { when, kind, platforms, region, source } of own) releases.set(`${when} ${platforms} ${region}`, { when, kind, platforms, region, source });
    const developers = union(own.map((row) => row.developers));
    let id = slug(own[0].title) || `game-${[...own[0].title].map((c) => c.codePointAt(0)!.toString(36)).join("")}`;
    if (taken.has(id)) id = `${id}-${slug(developers[0] ?? "other")}`;
    taken.add(id);
    return {
      id,
      title: own[0].title,
      genres: union(own.map((row) => row.genres)),
      developers,
      publishers: union(own.map((row) => row.publishers)),
      releases: [...releases.values()].sort((a, b) => compareWhen(a.when, b.when)),
      articleTitle: own.find((row) => row.articleTitle)?.articleTitle,
    };
  });
}

/** What happened to each game's dates between two readings of the lists */
export function compareGames(before: Game[], after: Game[], weeksAgo: number): Change[] {
  const earlier = new Map(before.map((game) => [game.id, game.releases.map((r) => r.when)]));
  return after.flatMap(({ id, releases }): Change[] => {
    const now = releases.map((r) => r.when);
    const then = earlier.get(id);
    if (!then) return [{ id, kind: "announced", from: "", to: now[0], weeksAgo }];
    const gone = then.find((when) => !now.includes(when));
    const added = now.find((when) => !then.includes(when));
    if (added === undefined) return [];
    // One date replaced another, or a first exact date joined the vague ones
    const firstDay = precision(added) === "day" && !then.some((when) => precision(when) === "day");
    if (gone === undefined && !firstDay) return [];
    const from = gone ?? then[0];
    return [{ id, kind: changeKind(from, added), from, to: added, weeksAgo }];
  });
}

/** Some links lead to an article about the whole series. Only accept one that shares the game's name. */
export function isAbout(article: string, title: string): boolean {
  const [a, b] = [article.replace(/ \(.*\)$/, ""), title].map((text) => plain(text).replace(/[^\p{L}\p{N}]+/gu, ""));
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return long.includes(short) && short.length / long.length >= 0.6;
}

/** The first sentences of an article's introduction, without the pronunciation notes */
export function summarise(intro: string): string | null {
  const text = intro
    .replace(/\s+/g, " ")
    .replace(/^([^.(]*?)\s*\((?:[^()]|\([^()]*\))*\)(?=[^.]*? (?:is|was|are) )/, "$1")
    .replace(/ ,/g, ",")
    .trim();
  const sentences = [...new Intl.Segmenter("en", { granularity: "sentence" }).segment(text)].map((s) => s.segment);
  if (!/\b(game|expansion|remake|remaster|compilation|collection)\b/i.test(sentences[0] ?? "")) return null;
  let summary = "";
  for (const sentence of sentences.slice(0, 3)) {
    if (summary && summary.length + sentence.length > 380) break;
    summary += sentence;
  }
  return summary.trim();
}
