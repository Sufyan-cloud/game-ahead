/** A small, polite client for Wikipedia's public API: one request at a time, inside its rate limits. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const API = "https://en.wikipedia.org/w/api.php";
// https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits
// Scripts may send 10 requests a minute, or 200 if their user agent includes a contact link.
// Set WIKIPEDIA_USER_AGENT to one that does, and this goes faster.
const identified = process.env.WIKIPEDIA_USER_AGENT;
const userAgent = identified || "release-calendar-build/1.0 (static site build script)";
const pause = identified ? 600 : 6_500;
const CACHE = ".cache/wikipedia";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let nextTurn = 0;

type Query = {
  error?: { code: string; info: string };
  parse?: { title: string; revid: number; text: string };
  query?: {
    pages: {
      title: string;
      missing?: boolean;
      extract?: string;
      pageviews?: Record<string, number | null>;
      revisions?: { revid: number; timestamp: string }[];
    }[];
    redirects?: { from: string; to: string; tofragment?: string }[];
    normalized?: { from: string; to: string }[];
  };
};

async function api(params: Record<string, string>): Promise<Query> {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", maxlag: "5", ...params })}`;
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, nextTurn - Date.now()));
    nextTurn = Date.now() + pause;
    let wait = attempt * 10_000;
    try {
      const response = await fetch(url, { headers: { "user-agent": userAgent }, signal: AbortSignal.timeout(60_000) });
      wait = Math.max(wait, Number(response.headers.get("retry-after") ?? 0) * 1000);
      if (!response.ok) throw new Error(`Wikipedia answered ${response.status}`);
      const body = (await response.json()) as Query;
      if (body.error?.code === "maxlag") throw new Error("Wikipedia is busy");
      if (body.error && body.error.code !== "missingtitle") throw new Error(body.error.info);
      return body;
    } catch (error) {
      if (attempt === 4) throw error;
      await sleep(wait);
    }
  }
}

/**
 * The version of a page that stood longest in the 24 hours before `at`.
 * Anyone can edit Wikipedia, and nonsense is usually undone within minutes, so the newest version
 * isn't always the best one to copy.
 */
export async function steadyRevision(title: string, at: Date): Promise<number | null> {
  const body = await api({
    action: "query", titles: title, prop: "revisions", rvprop: "ids|timestamp", rvlimit: "50", rvstart: at.toISOString(), rvdir: "older",
  });
  const page = body.query?.pages[0];
  if (!page || page.missing || !page.revisions?.length) return null;
  const since = at.getTime() - 86_400_000;
  let until = at.getTime();
  let best = { id: page.revisions[0].revid, stood: -1 };
  for (const { revid, timestamp } of page.revisions) {
    const from = Math.max(Date.parse(timestamp), since);
    if (until - from > best.stood) best = { id: revid, stood: until - from };
    until = from;
    if (from === since) break;
  }
  return best.id;
}

/** One version of a page. Versions never change, so each is only downloaded once. */
export async function pageHtml(revision: number): Promise<string> {
  const file = `${CACHE}/${revision}.html`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  const body = await api({ action: "parse", oldid: String(revision), prop: "text", disablelimitreport: "1" });
  const html = body.parse?.text ?? "";
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, html);
  return html;
}

export type Article = { title: string; intro: string; views: number };

/** Introductions and page views over the last 30 days, keyed by the title that was asked for. */
export async function articles(titles: string[]): Promise<Map<string, Article>> {
  // Good for the rest of the day, so running this twice doesn't ask for everything again
  const file = `${CACHE}/articles-${new Date().toISOString().slice(0, 10)}.json`;
  const found = new Map<string, Article>(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : []);
  titles = titles.filter((title) => !found.has(title));
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    const body = await api({
      action: "query", titles: batch.join("|"), redirects: "1",
      prop: "extracts|pageviews", exintro: "1", explaintext: "1", exlimit: "20", pvipdays: "30",
    });
    const pages = new Map(body.query?.pages.map((page) => [page.title, page]));
    const renamed = new Map(body.query?.normalized?.map((n) => [n.from, n.to]));
    const redirects = new Map(body.query?.redirects?.map((r) => [r.from, r]));
    for (const asked of batch) {
      const name = renamed.get(asked) ?? asked;
      const redirect = redirects.get(name);
      // A redirect to one section means the game is only a paragraph in someone else's article
      if (redirect?.tofragment) continue;
      const page = pages.get(redirect?.to ?? name);
      if (!page || page.missing || !page.extract) continue;
      const views = Object.values(page.pageviews ?? {}).reduce<number>((sum, n) => sum + (n ?? 0), 0);
      found.set(asked, { title: page.title, intro: page.extract, views });
    }
  }
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, JSON.stringify([...found]));
  return found;
}
