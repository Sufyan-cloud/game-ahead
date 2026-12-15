import type { Metadata } from "next";
import { GameCard } from "@/components/game-card";
import { MoveChart, type Move } from "@/components/move-chart";
import { toCalendarGame, upcoming } from "@/lib/calendar";
import { changes, findGame, meta } from "@/lib/games";
import { timeline } from "@/lib/horizon";

export const metadata: Metadata = {
  title: "What’s new",
  description: "Dates that have moved and games added to the calendar in the last four weeks.",
};

const weeks = ["This week", "Last week", "2 weeks ago", "3 weeks ago"];
const line = timeline(meta.updated);
const views = ({ game }: Move) => game.article?.views ?? 0;
const FIRST = { moves: 10, games: 9 };

export default function WhatsNew() {
  const all: Move[] = changes.flatMap((change) => {
    const game = findGame(change.id);
    return game ? [{ game, change }] : [];
  });

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
      <h1 className="page-title">What&rsquo;s new</h1>
      <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-soft">
        <span className="flex items-center gap-2"><i className="key was" /> before</span>
        <span className="flex items-center gap-2"><i className="key now" /> now</span>
        <span className="flex items-center gap-2"><i className="key now exact" /> an exact day</span>
      </p>

      {weeks.map((name, weeksAgo) => {
        const week = all.filter(({ change }) => change.weeksAgo === weeksAgo).sort((a, b) => views(b) - views(a) || a.game.title.localeCompare(b.game.title, "en"));
        const moves = week.filter(({ change }) => change.kind !== "announced");
        const fresh = week.filter(({ change }) => change.kind === "announced").map(({ game }) => game.id);
        const entries = upcoming(week.filter(({ game }) => fresh.includes(game.id)).map(({ game }) => toCalendarGame(game)), meta.updated)
          .filter(({ next }) => next)
          .sort((a, b) => fresh.indexOf(a.game.id) - fresh.indexOf(b.game.id));
        if (!week.length) return null;
        const cards = (list: typeof entries) => (
          <ul className="cards">{list.map((entry) => <GameCard key={entry.key} entry={entry} today={meta.updated} />)}</ul>
        );
        return (
          <section key={name} aria-labelledby={`week-${weeksAgo}`} className="mt-16">
            <h2 id={`week-${weeksAgo}`} className="week-title">{name}</h2>
            {moves.length > 0 && (
              <>
                <h3 className="mt-6 text-lg font-semibold">{moves.length} {moves.length === 1 ? "date" : "dates"} changed</h3>
                <MoveChart moves={moves.slice(0, FIRST.moves)} line={line} />
                {moves.length > FIRST.moves && (
                  <details className="more">
                    <summary className="button-quiet">Show {moves.length - FIRST.moves} more</summary>
                    <MoveChart moves={moves.slice(FIRST.moves)} line={line} header={false} />
                  </details>
                )}
              </>
            )}
            {entries.length > 0 && (
              <>
                <h3 className="mt-10 mb-3 text-lg font-semibold">{entries.length} {entries.length === 1 ? "game" : "games"} added</h3>
                {cards(entries.slice(0, FIRST.games))}
                {entries.length > FIRST.games && (
                  <details className="more">
                    <summary className="button-quiet">Show {entries.length - FIRST.games} more</summary>
                    {cards(entries.slice(FIRST.games))}
                  </details>
                )}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
