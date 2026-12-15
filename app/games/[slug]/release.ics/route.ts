import { findGame, games, meta } from "@/lib/games";
import { calendarFile } from "@/lib/ics";
import { precision } from "@/lib/when";

export const dynamic = "force-static";

const ahead = (when: string) => precision(when) === "day" && when >= meta.updated;

export const generateStaticParams = () =>
  games.filter(({ releases }) => releases.some(({ when }) => ahead(when))).map(({ id }) => ({ slug: id }));

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const game = findGame((await params).slug)!;
  const events = game.releases.filter(({ when }) => ahead(when)).map((release) => ({ game, release }));
  return new Response(calendarFile(game.title, events, meta.updated), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
