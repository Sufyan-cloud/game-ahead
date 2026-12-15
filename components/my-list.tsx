"use client";

import { useState } from "react";
import { nextRelease, tint, type CalendarGame } from "@/lib/calendar";
import { describeMove } from "@/lib/changes";
import { mainGroup } from "@/lib/genres";
import { calendarFile } from "@/lib/ics";
import { useMyList, type Saved } from "@/lib/my-list";
import { families } from "@/lib/platforms";
import { site } from "@/lib/site";
import { compareWhen, daysBetween, formatWhen, precision, type When } from "@/lib/when";
import { Cover } from "./cover";
import { releaseDetails } from "./game-card";
import { Heart, HeartIcon } from "./save-button";
import { SoonLink } from "./soon-link";
import { useMounted, useToday } from "./use-client-value";

type Item = { id: string; saved: Saved; kept: boolean; game?: CalendarGame; release?: CalendarGame["releases"][number]; when: When };

export function MyList({ games, builtOn }: { games: CalendarGame[]; builtOn: string }) {
  const mounted = useMounted();
  const today = useToday(builtOn);
  const saved = useMyList((list) => list.games);
  // Games taken off the list stay on the page until you leave it, so a slip is easy to undo
  const [dropped, setDropped] = useState<Record<string, Saved>>({});
  if (!mounted) return <div className="min-h-dvh" />;

  const toggle = ({ id, saved: own, kept }: Item) => {
    const { save, remove } = useMyList.getState();
    if (!kept) return save(id, own);
    setDropped((games) => ({ ...games, [id]: own }));
    remove(id);
  };

  const items = Object.entries({ ...dropped, ...saved })
    .map(([id, own]): Item => {
      const game = games.find((each) => each.id === id);
      const release = game && (nextRelease(game.releases, today) ?? game.releases.at(-1));
      return { id, saved: own, kept: id in saved, game, release, when: release?.when ?? own.when };
    })
    .sort((a, b) => compareWhen(a.when, b.when));

  return (
    <>
      {items.length ? (
        <ul className="mt-8">
          {items.map((item) => <Row key={item.id} item={item} today={today} toggle={() => toggle(item)} />)}
        </ul>
      ) : (
        <div className="empty">
          <HeartIcon className="size-24" />
          <p className="mt-6 text-2xl font-semibold">Nothing here yet</p>
          <p className="mt-2 text-soft">Press the heart on a game to keep it here.</p>
          <SoonLink href="/" className="button-main mt-6">Find games</SoonLink>
        </div>
      )}
      {items.length > 0 && (
        <p className="mt-8 flex flex-wrap items-center gap-4 text-soft">
          <Download items={items.filter((item) => item.kept)} today={today} />
          Your list is kept in this browser and nowhere else.
        </p>
      )}
      <Follow />
    </>
  );
}

function Row({ item: { id, saved, kept, game, release, when }, today, toggle }: { item: Item; today: string; toggle: () => void }) {
  const days = precision(when) === "day" ? daysBetween(today, when) : null;
  const moved = game && kept && saved.when !== when;
  const gone = !game && (days === null || days > 0);
  const [big, small] =
    days === null ? [when.slice(0, 4) || "?", when ? "no date yet" : "no date"] : days > 0 ? [String(days), days === 1 ? "day" : "days"] : ["Out", days === 0 ? "today" : "now"];

  const gotIt = (event: React.MouseEvent<HTMLElement>) => {
    // This note goes away with its button, so hand the keyboard's place to the game
    event.currentTarget.closest("li")!.querySelector<HTMLElement>(".card-title")!.focus({ preventScroll: true });
    useMyList.getState().seen(id, when);
  };

  return (
    <li className={`wait tinted ${kept ? "" : "dropped"}`} style={tint(when)}>
      <p className="wait-days"><b>{big}</b> {small}</p>
      <div className="wait-card">
        <Cover name={saved.title} group={mainGroup(game?.genres ?? [])} shape="wide" className="wait-art" />
        <div className="min-w-0 flex-1 py-3">
          {game ? <SoonLink href={`/games/${id}/`} className="card-title text-xl">{game.title}</SoonLink> : <span className="text-xl font-semibold">{saved.title}</span>}
          <p>{formatWhen(when)}</p>
          {!kept && <p>Off your list. Changed your mind? Press {game ? "the heart" : "Undo"}.</p>}
          {kept && release && <p className="card-details">{releaseDetails(release)}</p>}
          {kept && gone && <p className="card-details">No longer on the calendar. It may have been cancelled or renamed.</p>}
          {moved && (
            <p className="news">
              <span>{describeMove(saved.when, when)}</span>
              <button type="button" className="link" onClick={gotIt}>Got it</button>
            </p>
          )}
        </div>
        {game ? (
          <Heart saved={kept} title={game.title} onClick={toggle} />
        ) : (
          <button type="button" className="button-quiet relative z-10 mr-2" onClick={toggle}>{kept ? "Remove" : "Undo"}</button>
        )}
      </div>
    </li>
  );
}

/** One file with all the dates, for people who'd rather have them in their own calendar */
function Download({ items, today }: { items: Item[]; today: string }) {
  const events = items.flatMap(({ game, release }) => (game && release && precision(release.when) === "day" && release.when >= today ? [{ game, release }] : []));
  if (!events.length) return null;
  const download = () => {
    const url = URL.createObjectURL(new Blob([calendarFile("My games", events, today)], { type: "text/calendar" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "my-games.ics" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return <button type="button" className="button-quiet text-text" onClick={download}>Add these dates to my calendar</button>;
}

const CopyIcon = ({ done }: { done: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {done ? <path d="m5 12.5 4.5 4.5L19 7" /> : <path d="M9 9h10v11H9zM5 15V4h10" />}
  </svg>
);

function Follow() {
  const [result, setResult] = useState<{ id: string; copied: boolean } | null>(null);
  const feeds: [string, string][] = [["all", "All games"], ...Object.entries(families)];
  const address = (id: string) => `${site.url}/feeds/${id}.ics`;
  const copy = async (id: string) => {
    const copied = await navigator.clipboard.writeText(address(id)).then(() => true, () => false);
    setResult({ id, copied });
  };
  return (
    <section className="follow">
      <h2>Get dates in your own calendar</h2>
      <p className="mt-2 max-w-prose text-soft">Press a platform to copy its link, then add it to Google Calendar, Apple Calendar or Outlook as a calendar to subscribe to. When a date moves, your calendar moves too.</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        {feeds.map(([id, name]) => (
          <button key={id} type="button" className="button-quiet" onClick={() => void copy(id)}>
            <CopyIcon done={result?.id === id && result.copied} /> {name}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-6 text-soft">
        {result?.copied && `Link copied for ${feeds.find(([id]) => id === result.id)![1].replace("All games", "all games")}.`}
        {result && !result.copied && <>Your browser didn&rsquo;t allow copying. Here&rsquo;s the link: <span className="break-all text-text select-all">{address(result.id)}</span></>}
      </p>
    </section>
  );
}
