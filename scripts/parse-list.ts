import { load, type CheerioAPI } from "cheerio";
import { readGenres } from "../lib/genres.ts";
import { readPlatforms } from "../lib/platforms.ts";
import type { Kind, Release, Source } from "../lib/types.ts";
import type { When } from "../lib/when.ts";

/** One line of a release list */
export type Row = Release & {
  title: string;
  genres: string[];
  developers: string[];
  publishers: string[];
  /** Title of the game's own Wikipedia article */
  articleTitle?: string;
};

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const regions: Record<string, string> = { JP: "Japan", NA: "North America", EU: "Europe", AS: "Asia", KR: "South Korea", CN: "China", UK: "UK", US: "US", AU: "Australia" };
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const isBlank = (text: string) => !text || /^(unknown|tba|—|n\/a|—n\/a)$/i.test(text);

/** "January 7" → "2027-01-07", "March" → "2027-03", "Q1/Q2" → "2027-Q1/Q2", "Unknown" → "2027" */
export function readWhen(text: string, year: number | null): When | null {
  if (year === null) return "";
  const day = text.match(/^([A-Z][a-z]+)(?: (\d{1,2}))?(?:, (\d{4}))?$/);
  const month = day ? months.indexOf(day[1]) + 1 : 0;
  if (day && month) {
    const base = `${day[3] ?? year}-${String(month).padStart(2, "0")}`;
    return day[2] ? `${base}-${day[2].padStart(2, "0")}` : base;
  }
  if (/^Q[1-4](\/Q[1-4])?$/.test(text)) return `${year}-${text}`;
  return isBlank(text) ? String(year) : null;
}

const kindWords: [RegExp, Kind][] = [
  [/original/i, "new"], [/remake/i, "remake"], [/remaster/i, "remaster"], [/full release/i, "full"], [/early access/i, "early"],
  [/compilation/i, "collection"], [/expansion/i, "expansion"], [/rerelease|limited/i, "rerelease"], [/episod/i, "episode"], [/port/i, "port"],
];
const readKind = (text: string) => kindWords.find(([word]) => word.test(text))?.[1];

/** "Claymore Game Studios, Engine Software" → two names, but "Konami Digital, Inc." stays whole */
export const readCompanies = (text: string) => [
  ...new Set(
    text
      .replace(/\b(JP|WW|NA|EU|AS):/g, ",")
      .split(/,(?!\s*(?:Inc|Ltd|LLC|Co|Corp|S\.?A|GmbH)\b)/)
      .map(tidy)
      .filter((name) => !isBlank(name)),
  ),
];

function readDate(text: string): string | undefined {
  const iso = text.match(/\((\d{4}-\d{2}-\d{2})\)/);
  if (iso) return iso[1];
  const us = text.match(/\(([A-Z][a-z]+) (\d{1,2}), (\d{4})\)/);
  const uk = text.match(/\((\d{1,2}) ([A-Z][a-z]+) (\d{4})\)/);
  const [d, m, y] = us ? [us[2], us[1], us[3]] : uk ? [uk[1], uk[2], uk[3]] : [];
  const month = m ? months.indexOf(m) + 1 : 0;
  return d && month ? `${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}` : undefined;
}

/** The newest article cited for a row: what it's called, who published it, and where it is */
function readSource($: CheerioAPI, row: ReturnType<CheerioAPI>): Source | undefined {
  const sources = row.find("sup.reference a").toArray().flatMap((link) => {
    const note = $(`[id="${($(link).attr("href") ?? "").slice(1)}"]`);
    const external = note.find("a.external").first();
    const url = external.attr("href");
    if (!url || !/^https?:/.test(url)) return [];
    const site = tidy(note.find("cite i").first().text()) || new URL(url).hostname.replace(/^www\./, "");
    return [{ title: tidy(external.text()).replace(/^["“]|["”]$/g, ""), site, date: readDate(note.text()), url: url.replace(/^http:/, "https:") }];
  });
  return sources.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];
}

/**
 * Reads every release table on a list page. `year` is the year the page covers; the "in development"
 * page passes null, and uses its own headings ("2028") where it has them.
 */
export function parseList(html: string, year: number | null): { rows: Row[]; problems: string[] } {
  const $ = load(html);
  $("style, .sr-only, .mw-editsection").remove();
  const rows: Row[] = [];
  const problems: string[] = [];

  $("table.wikitable").each((_, table) => {
    const lines = $(table).find("tr");
    const headings = lines.first().find("th").toArray().map((cell) => tidy($(cell).text()));
    const column = (name: RegExp) => headings.findIndex((heading) => name.test(heading));
    const at = { title: column(/^Title/), date: column(/date/i), platforms: column(/^Platform/), kind: column(/^Type/), genres: column(/^Genre/), developers: column(/^Developer/), publishers: column(/^Publisher/) };
    if (at.title < 0 || at.platforms < 0) return; // a legend, or films based on games

    const section = tidy($(table).prevAll(".mw-heading").first().find("h2, h3").text());
    if (section === "Unknown status") return;
    const tableYear = year ?? (/^\d{4}$/.test(section) ? Number(section) : null);

    // Lay the cells out on a grid, so cells that span several rows or columns count in each
    const grid: ReturnType<CheerioAPI>[][] = [];
    lines.slice(1).each((r, line) => {
      grid[r] ??= [];
      let c = 0;
      $(line).children("td, th").each((_, cell) => {
        while (grid[r][c]) c++;
        const [down, across] = [Number($(cell).attr("rowspan") ?? 1), Number($(cell).attr("colspan") ?? 1)];
        for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) (grid[r + y] ??= [])[c + x] = $(cell);
        c += across;
      });
    });

    grid.slice(0, lines.length - 1).forEach((cells, r) => {
      const source = readSource($, lines.eq(r + 1));
      const text = (index: number) => {
        const cell = cells[index]?.clone();
        if (!cell) return "";
        cell.find("sup").remove();
        cell.find("br, li").after(", ");
        return tidy(cell.text()).replace(/(, )+$/, "").replace(/\s+,/g, ",");
      };

      const full = text(at.title);
      const region = full.match(/ \(((?:[A-Z]{2})(?:\/[A-Z]{2})*)\)$/);
      const title = region ? full.slice(0, region.index) : full;
      if (!title) return;

      const when = at.date < 0 ? "" : readWhen(text(at.date), tableYear);
      if (when === null) problems.push(`${title}: can't read the date "${text(at.date)}"`);
      const { platforms, unknown } = readPlatforms(text(at.platforms));
      if (unknown.length) problems.push(`${title}: unknown platform ${unknown.join(", ")}`);
      const genres = readGenres(text(at.genres));
      if (genres.unknown.length) problems.push(`${title}: unknown genre ${genres.unknown.join(", ")}`);

      // Only trust a link that covers the whole title: part of a title often links to the series
      const link = cells[at.title].find("a").first();
      const href = link.attr("href") ?? "";
      const own = href.startsWith("/wiki/") && !href.includes("#") && [title, full].includes(tidy(link.text()));

      rows.push({
        title,
        when: when ?? (tableYear ? String(tableYear) : ""),
        kind: readKind(text(at.kind)),
        platforms,
        region: region ? region[1].split("/").map((code) => regions[code]).filter(Boolean).join(" and ") || undefined : undefined,
        genres: genres.genres,
        developers: readCompanies(text(at.developers)),
        publishers: readCompanies(text(at.publishers)),
        articleTitle: own ? decodeURIComponent(href.slice(6)).replace(/_/g, " ") : undefined,
        source,
      });
    });
  });
  return { rows, problems };
}
