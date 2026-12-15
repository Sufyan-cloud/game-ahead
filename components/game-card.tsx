import { ViewTransition } from "react";
import { isNew, tint, type Entry } from "@/lib/calendar";
import { mainGroup } from "@/lib/genres";
import { kinds, type Release } from "@/lib/types";
import { Cover } from "./cover";
import { SaveButton } from "./save-button";
import { SoonLink } from "./soon-link";

/** Keeps small words with the word after them, so no line ends in "The" or "A" */
export const keepTogether = (title: string) => title.replace(/(^| )(a|an|the|of|in|to|for|from|and|&) (?=\S)/gi, "$1$2\u00a0");

/** Sets a title as large as it can be: short names stretch out wide, long ones stand closer together. */
export function titleStyle(title: string, scale = 1): React.CSSProperties {
  const longest = Math.max(...keepTogether(title).split(/[ -]+/).map((word) => word.length));
  const [width, size] =
    title.length <= 9 ? [125, 13] : title.length <= 17 ? [112, 10.4] : title.length <= 28 ? [100, 8.8] : title.length <= 44 ? [86, 7.8] : [76, 6.8];
  const fits = 88 / (longest * 0.0062 * width); // so the longest word stays on one line
  return { fontSize: `${Math.min(size * scale, fits).toFixed(2)}cqi`, fontStretch: `${width}%` };
}

/** "PC, Switch 2 · Remake · Japan", only breaking between the parts and never inside one */
export function releaseDetails({ platforms, kind, region }: Pick<Release, "platforms" | "kind" | "region">) {
  const parts = [platforms.map(unbroken).join(", ") || unbroken("Platforms not announced")];
  if (kind && kind !== "new") parts.push(unbroken(kinds[kind]));
  if (region) parts.push(unbroken(region));
  return parts.join("\u00a0· ");
}
const unbroken = (text: string) => text.replaceAll(" ", "\u00a0");

/** Big enough to get a poster: plenty of people are reading about it, and it isn't a re-release. */
export const isPoster = (entry: Entry) => entry.game.views >= 4000 && isNew(entry);

export function GameCard({ entry, today, look }: { entry: Entry; today: string; look?: "poster" }) {
  const { game, release, next } = entry;
  const group = mainGroup(game.genres);
  const poster = look === "poster" || isPoster(entry);
  const art = <Cover name={game.title} group={group} shape={poster ? "wide" : "square"} className={poster ? "poster-art" : "ticket-art"} />;

  return (
    <li className={`tinted ${poster ? "poster" : "ticket"}`} style={tint(release.when)}>
      {/* Only one card may share its artwork with the game's page */}
      {next ? <ViewTransition name={`cover-${game.id}`} share="morph" default="none">{art}</ViewTransition> : art}
      <div className="card-text">
        <SoonLink href={`/games/${game.id}/`} className="card-title">
          <span style={poster ? titleStyle(game.title) : undefined}>{poster ? keepTogether(game.title) : game.title}</span>
        </SoonLink>
        <p className="card-details">{releaseDetails(release)}</p>
      </div>
      <SaveButton id={game.id} title={game.title} when={release.when} today={today} />
    </li>
  );
}
