import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Change, Game, Meta } from "./types.ts";

// Read while the site is being built; none of this runs in the browser
const read = <T,>(name: string) => JSON.parse(readFileSync(join(process.cwd(), "data", `${name}.json`), "utf8")) as T;

export const games = read<Game[]>("games");
export const changes = read<Change[]>("changes");
export const meta = read<Meta>("meta");

const byId = new Map(games.map((game) => [game.id, game]));
export const findGame = (id: string) => byId.get(id);
