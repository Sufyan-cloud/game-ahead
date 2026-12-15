import { nextRelease } from "./calendar.ts";
import { mainGroup } from "./genres.ts";
import type { Game } from "./types.ts";

/**
 * "More like this": games that share genres or a studio. Sharing a rare genre says more than sharing
 * a common one, so "Rhythm" counts for a lot and "Action" for little. The same goes for the kind of
 * game it is at heart: someone looking at a horror game wants another horror game.
 */
export function findSimilar(games: Game[], today: string) {
  const ahead = games.filter((game) => nextRelease(game.releases, today));
  const hearts = new Map(ahead.map((game) => [game.id, mainGroup(game.genres)]));
  const weight = rarity(ahead.flatMap(({ genres }) => genres), ahead.length);
  const heartWeight = rarity([...hearts.values()], ahead.length);
  const studios = (game: Game) => new Set([...game.developers, ...game.publishers]);

  return (game: Game, most: number): Game[] => {
    const own = studios(game);
    const heart = mainGroup(game.genres);
    return ahead
      .filter((other) => other.id !== game.id)
      .map((other) => {
        const shared = other.genres.filter((genre) => game.genres.includes(genre)).reduce((sum, genre) => sum + weight(genre), 0);
        const extra = other.genres.filter((genre) => !game.genres.includes(genre)).length * 0.4;
        const studio = [...studios(other)].some((name) => own.has(name)) ? 2.5 : 0;
        const kind = shared && hearts.get(other.id) === heart ? heartWeight(heart) * 0.8 : 0;
        return { other, score: shared || studio ? shared - extra + studio + kind + Math.log10(1 + (other.article?.views ?? 0)) * 0.65 : 0 };
      })
      .filter(({ score }) => score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, most)
      .map(({ other }) => other);
  };
}

/** How much sharing something says: nothing if every game has it, more the fewer do */
function rarity(all: string[], total: number) {
  const count = new Map<string, number>();
  for (const each of all) count.set(each, (count.get(each) ?? 0) + 1);
  return (each: string) => Math.log(total / (count.get(each) ?? total));
}
