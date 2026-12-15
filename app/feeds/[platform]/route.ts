import { toCalendarGame, upcoming } from "@/lib/calendar";
import { games, meta } from "@/lib/games";
import { calendarFile } from "@/lib/ics";
import { families, familiesOf, type Family } from "@/lib/platforms";

export const dynamic = "force-static";

/** Calendars people can follow from their own calendar app: /feeds/all.ics, /feeds/pc.ics, … */
export const generateStaticParams = () => ["all", ...Object.keys(families)].map((family) => ({ platform: `${family}.ics` }));

export async function GET(_: Request, { params }: { params: Promise<{ platform: string }> }) {
  const family = (await params).platform.replace(".ics", "") as Family | "all";
  const entries = upcoming(games.map(toCalendarGame), meta.updated).filter(
    ({ release }) => family === "all" || familiesOf(release.platforms).includes(family),
  );
  const name = family === "all" ? "Game Ahead" : `Game Ahead: ${families[family]}`;
  return new Response(calendarFile(name, entries, meta.updated), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
