import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { Cover } from "@/components/cover";
import { GameCard, keepTogether, releaseDetails, titleStyle } from "@/components/game-card";
import { Leaf } from "@/components/leaf";
import { SaveButton } from "@/components/save-button";
import { nextRelease, tint, toCalendarGame, upcoming } from "@/lib/calendar";
import { changes, findGame, games, meta } from "@/lib/games";
import { genreGroups, groups, mainGroup } from "@/lib/genres";
import { familiesOf } from "@/lib/platforms";
import { findSimilar } from "@/lib/similar";
import { site } from "@/lib/site";
import type { Change, Game, Release, Source } from "@/lib/types";
import { formatDay, formatRough, formatWhen, precision } from "@/lib/when";

export const dynamicParams = false;
export const generateStaticParams = () => games.map(({ id }) => ({ slug: id }));

type Props = { params: Promise<{ slug: string }> };

const today = meta.updated;
const similar = findSimilar(games, today);
/** The release to show: the next one, or the last one if it's already out */
const main = (game: Game) => nextRelease(game.releases, today) ?? game.releases.at(-1)!;

const busy = new Map<string, number>();
for (const { releases } of games)
  for (const day of new Set(releases.map(({ when }) => when)))
    if (precision(day) === "day" && day >= today) busy.set(day, (busy.get(day) ?? 0) + 1);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = findGame((await params).slug)!;
  const { when, platforms } = main(game);
  const date = when ? formatRough(when) : "not announced";
  const by = game.developers.length ? `, by ${game.developers.join(" and ")}` : "";
  const description = [`Release date: ${date}`, platforms.length && `Platforms: ${platforms.join(", ")}`, game.genres.length && `${game.genres.join(", ")}${by}`].filter(Boolean).join(". ");
  return {
    title: game.title,
    description: `${description}.`,
    openGraph: { title: when ? `${game.title}: ${date}` : game.title, description: `${description}.`, siteName: site.name, type: "website", locale: "en_GB", images: [{ url: `${site.url}/opengraph-image.png`, width: 1200, height: 630, alt: "" }] },
  };
}

export default async function GamePage({ params }: Props) {
  const game = findGame((await params).slug)!;
  const release = main(game);
  const group = mainGroup(game.genres);
  const moves = changes.filter(({ id, kind }) => id === game.id && kind !== "announced");
  const families = familiesOf(game.releases.flatMap(({ platforms }) => platforms));
  const alike = upcoming(similar(game, 4).map(toCalendarGame), today).filter(({ next }) => next);

  return (
    <article className="game tinted" style={tint(release.when)}>
      <header className="game-top">
        <ViewTransition name={`cover-${game.id}`} share="morph" default="none">
          <Cover name={game.title} group={group} shape="banner" className="game-banner" />
        </ViewTransition>
        <div className="game-title">
          <div>
            <h1 style={titleStyle(game.title, 1.15)}>{keepTogether(game.title)}</h1>
            <p>{releaseDetails(release)}</p>
          </div>
        </div>
      </header>

      <div className="game-body">
        <aside aria-label="Release date">
          <Leaf when={release.when} builtOn={today} busy={busy} />
          <Credit source={release.source} />
        </aside>

        <div className="min-w-0 space-y-10">
          <div className="flex flex-wrap gap-2.5">
            <SaveButton id={game.id} title={game.title} when={release.when} today={today} look="button" />
            {precision(release.when) === "day" && release.when >= today && (
              <a className="button-quiet" href={`${process.env.BASE_PATH}/games/${game.id}/release.ics`}>Add to calendar</a>
            )}
            <a className="button-quiet" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${game.title} game trailer`)}`}>Find trailers</a>
            {families.includes("pc") && (
              <a className="button-quiet" href={`https://store.steampowered.com/search/?term=${encodeURIComponent(game.title)}`}>Find on Steam</a>
            )}
          </div>

          {game.article && (
            <div>
              <p className="max-w-prose text-lg leading-relaxed">{game.article.summary}</p>
              <p className="mt-2 text-sm text-soft">
                Shortened from <a className="link" href={`https://en.wikipedia.org/wiki/${encodeURIComponent(game.article.title.replaceAll(" ", "_"))}`}>Wikipedia</a>,{" "}
                <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
              </p>
            </div>
          )}

          <dl className="facts">
            <Fact name={game.genres.length === 1 ? "Genre" : "Genres"}>
              {game.genres.map((genre) => <Search key={genre} text={genre} />)}
            </Fact>
            {sameStudios(game) ? (
              <Fact name="Made and published by">{game.developers.map((name) => <Search key={name} text={name} />)}</Fact>
            ) : (
              <>
                <Fact name="Made by">{game.developers.map((name) => <Search key={name} text={name} />)}</Fact>
                <Fact name="Published by">{game.publishers.map((name) => <Search key={name} text={name} />)}</Fact>
              </>
            )}
          </dl>

          {moves.length > 0 && (
            <section>
              <h2>How the date has changed</h2>
              <ul className="mt-3 divide-y divide-line">
                {moves.map((move) => <Move key={`${move.weeksAgo}${move.to}`} {...move} />)}
              </ul>
            </section>
          )}

          {game.releases.length > 1 && (
            <section>
              <h2>All releases</h2>
              <ul className="mt-3 divide-y divide-line">
                {game.releases.map((each, i) => <ReleaseRow key={i} release={each} />)}
              </ul>
            </section>
          )}
        </div>
      </div>

      {alike.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <h2 className="mb-5">More like this</h2>
          <ul className="cards even">
            {alike.map((entry) => <GameCard key={entry.key} entry={entry} today={today} look="poster" />)}
          </ul>
          <p className="mt-5">
            <Link className="link font-semibold" href={`/?genre=${genreGroups(game.genres)[0]}`}>All {groups[group].toLowerCase()} games</Link>
          </p>
        </section>
      )}
    </article>
  );
}

const sameStudios = ({ developers, publishers }: Game) =>
  publishers.length === 0 || (developers.length === publishers.length && developers.every((name) => publishers.includes(name)));

function Fact({ name, children }: { name: string; children: React.ReactNode[] }) {
  if (!children.length) return null;
  return <div><dt>{name}</dt><dd>{children}</dd></div>;
}

/** Every fact is a way back into the calendar: more by this studio, more of this genre */
const Search = ({ text }: { text: string }) => (
  <Link className="link" prefetch={false} href={`/?q=${encodeURIComponent(text)}`}>{text}</Link>
);

const ago = ["this week", "last week", "2 weeks ago", "3 weeks ago"];

function Move({ from, to, weeksAgo }: Change) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 py-2.5">
      <s className="text-soft">{formatWhen(from)}</s>
      <span><span aria-hidden="true">→</span><span className="sr-only">changed to</span></span>
      <b>{formatWhen(to)}</b>
      <span className="text-soft">{ago[weeksAgo]}</span>
    </li>
  );
}

function ReleaseRow({ release }: { release: Release }) {
  return (
    <li className="grid gap-x-6 py-2.5 sm:grid-cols-[14rem_1fr]">
      <b>{formatWhen(release.when)}</b>
      <span className="text-soft">
        {releaseDetails(release)}
        {release.source?.url && <> · <a className="link" href={release.source.url}>{release.source.site}</a></>}
      </span>
    </li>
  );
}

function Credit({ source }: { source?: Source }) {
  if (!source) return null;
  const { title, site, date, url } = source;
  return (
    <p className="mt-3 text-sm text-soft">
      Reported by {url ? <a className="link" href={url} title={title}>{site}</a> : site}
      {date && <> on {formatDay(date)}</>}
    </p>
  );
}
