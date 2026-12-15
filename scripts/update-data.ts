/**
 * Reads the release lists on Wikipedia and writes data/*.json, which the site is built from.
 *
 *   npm run data
 *
 * It also reads the lists as they were 1, 2, 3 and 4 weeks ago, to find out which dates have moved.
 * If the result looks wrong, it stops without touching the files, so the site keeps its last good data.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Change, Game, Meta } from "../lib/types.ts";
import { addDays, precision, span } from "../lib/when.ts";
import { buildGames, compareGames, isAbout, summarise } from "./games.ts";
import { parseList, type Row } from "./parse-list.ts";
import { articles, pageHtml, steadyRevision } from "./wikipedia.ts";

const WEEKS = 4;
const KEEP_DAYS = 30; // games stay this long after their release, so links to them keep working

const now = new Date();
const today = now.toISOString().slice(0, 10);
const years = [...new Set([addDays(today, -KEEP_DAYS), today, addDays(today, 365)].map((day) => Number(day.slice(0, 4))))];
const lists = [
  ...years.map((year) => ({ title: `List of video games released in ${year}`, year })),
  { title: "List of video games in development", year: null },
];

async function readLists(at: Date) {
  const rows: Row[] = [];
  const problems: string[] = [];
  const read: Meta["lists"] = [];
  for (const { title, year } of lists) {
    const revision = await steadyRevision(title, at);
    if (!revision) continue;
    const page = parseList(await pageHtml(revision), year);
    rows.push(...page.rows);
    problems.push(...page.problems);
    read.push({ title, revision });
    console.log(`  ${title}: ${page.rows.length} rows`);
  }
  return { games: buildGames(rows), problems, read };
}

const isCurrent = (game: Game) =>
  game.releases.some(({ when }) => (span(when)?.end ?? "9999") >= addDays(today, -KEEP_DAYS));

console.log("Reading the lists");
const current = await readLists(now);
const games = current.games.filter(isCurrent);

console.log("Reading them as they were in past weeks");
const changes: Change[] = [];
let newer = current.games;
for (let week = 1; week <= WEEKS; week++) {
  const { games: older } = await readLists(new Date(now.getTime() - week * 7 * 86_400_000));
  changes.push(...compareGames(older, newer, week - 1));
  newer = older;
}

console.log("Reading the games' own articles");
const titles = [...new Set(games.flatMap((game) => game.articleTitle ?? []))];
const found = await articles(titles);
const owners = Map.groupBy(games.filter((g) => g.articleTitle && found.has(g.articleTitle)), (g) => found.get(g.articleTitle!)!.title);
const finished: Game[] = games.map(({ articleTitle, ...game }) => {
  const article = articleTitle ? found.get(articleTitle) : undefined;
  const own = article && owners.get(article.title)?.length === 1 && isAbout(article.title, game.title);
  const summary = own ? summarise(article.intro) : null;
  return article && summary ? { ...game, article: { title: article.title, summary, views: article.views } } : game;
});

// A link is only kept for sites the lists cite more than once, in case someone has slipped in a bad one
const sites = new Map<string, number>();
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const releases = finished.flatMap((game) => game.releases);
for (const { source } of releases) if (source?.url) sites.set(host(source.url), (sites.get(host(source.url)) ?? 0) + 1);
for (const { source } of releases) if (source?.url && sites.get(host(source.url)) === 1) delete source.url;

const ids = new Set(finished.map((game) => game.id));
const kept = changes.filter(({ id, to }) => ids.has(id) && (span(to)?.end ?? "9999") >= today);

// Check before writing anything
const dated = finished.filter((game) => game.releases.some(({ when }) => precision(when) === "day" && when >= today)).length;
let previous = 0;
try {
  previous = (JSON.parse(readFileSync("data/games.json", "utf8")) as Game[]).length;
} catch {
  // first run
}
const wrong = [
  dated < 60 && `only ${dated} games have a date`,
  finished.length < Math.max(400, previous * 0.6) && `only ${finished.length} games, down from ${previous}`,
  current.problems.length > finished.length * 0.05 && `${current.problems.length} cells couldn't be read`,
  finished.length !== ids.size && "two games share an id",
].filter(Boolean);
if (wrong.length) {
  console.error(`The lists look wrong (${wrong.join("; ")}). Nothing was changed.`);
  process.exit(1);
}

const onePerLine = (items: unknown[]) => `[\n${items.map((item) => JSON.stringify(item)).join(",\n")}\n]\n`;
finished.sort((a, b) => a.id.localeCompare(b.id, "en"));
writeFileSync("data/games.json", onePerLine(finished));
writeFileSync("data/changes.json", onePerLine(kept));
writeFileSync("data/meta.json", `${JSON.stringify({ updated: today, lists: current.read } satisfies Meta, null, 2)}\n`);
console.log(`\n${finished.length} games, ${dated} with a date, ${finished.filter((g) => g.article).length} with an article, ${kept.length} changes`);
if (current.problems.length) console.log(`${current.problems.length} cells skipped:\n  ${current.problems.slice(0, 20).join("\n  ")}`);
