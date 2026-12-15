"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Entry } from "@/lib/calendar";
import { tint } from "@/lib/calendar";
import { along, heightAt, outline, pickFlags, ridge, scatter, timeline, weekAround, type Flag, type Star } from "@/lib/horizon";
import { addDays, formatDayShort, formatMonth, formatMonthShort, formatWhen } from "@/lib/when";
import { useMounted } from "./use-client-value";

type Props = {
  today: string;
  /** Releases with an exact day, and games without one: everything, then what fits the filters */
  dated: Entry[];
  undated: Entry[];
  shownDated: Entry[];
  shownUndated: Entry[];
};

/** Marks the part of the calendar where nothing has a date */
export const NIGHT = "night";

/**
 * The note beside the pointer. `share` is how far across it is, so the note never runs off the edge.
 * `games` is what the calendar showed at the time: once a filter changes, the note may be wrong.
 */
type Hint = { x: number; y: number; share: number; below: boolean; title: string; detail: string; names?: string[]; games: Entry[] };

/** Is the sun or a mountain in front of this point? The faint mountains behind a filter don't count: stars show through them. */
const covered = (x: number, y: number) => !!document.elementFromPoint(x, y)?.matches(".sun, .ridge path:not(.far)");

/**
 * The year ahead as a landscape. Peaks are busy weeks, stars are games without a date, flags are the
 * games people read about most, and the sun follows you as you scroll through the calendar below.
 */
export function Horizon({ today, dated, undated, shownDated, shownUndated }: Props) {
  const section = useRef<HTMLElement>(null);
  const router = useRouter();
  const mounted = useMounted();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [hint, setHint] = useState<Hint | null>(null);

  const line = useMemo(() => timeline(today), [today]);
  const all = useMemo(() => ridge(dated, line), [dated, line]);
  const shown = useMemo(() => ridge(shownDated, line), [shownDated, line]);
  const peak = Math.max(...all);
  const stars = useMemo(() => scatter(undated, line), [undated, line]);
  const visible = useMemo(() => new Set(shownUndated.map((entry) => entry.key)), [shownUndated]);
  const wide = useMemo(() => pickFlags(shownDated, line, 5, 0.05), [shownDated, line]);
  const narrow = useMemo(() => pickFlags(shownDated, line, 2, 0.16), [shownDated, line]);
  const perMonth = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { release } of shownDated) counts.set(release.when.slice(0, 7), (counts.get(release.when.slice(0, 7)) ?? 0) + 1);
    return counts;
  }, [shownDated]);
  const filtered = shownDated.length !== dated.length || shownUndated.length !== undated.length;

  // The sun follows the calendar: find the day at the top of the screen and go there
  useEffect(() => {
    const element = section.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const strip = element.getBoundingClientRect().bottom;
      let day = today;
      for (const row of document.querySelectorAll<HTMLElement>("[data-day]")) {
        if (row.getBoundingClientRect().top > strip + 60) break;
        day = row.dataset.day!;
      }
      // Past the last date there are only games without one: the sun sets and the stars come out
      const night = day === NIGHT;
      const at = night ? 1 : along(day, line);
      element.style.setProperty("--at", String(at));
      element.style.setProperty("--rise", night ? "-0.9" : heightAt(all, at, peak).toFixed(3));
      element.style.setProperty("--night", night ? "1" : "0");
      element.style.setProperty("--folded", Math.min(1, window.scrollY / Math.max(1, element.offsetHeight - 104)).toFixed(3));
      setMonth(night ? "" : day.slice(0, 7));
    };
    const onScroll = () => {
      setHint(null); // what it pointed at has moved
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [today, line, all, peak, shownDated]);

  /**
   * What's under the pointer: a star if you can see one close by, otherwise the week below it. Stars
   * are looked up where they're drawn, because they sink as the page scrolls.
   */
  function find(event: React.MouseEvent<HTMLElement>): { star?: Star; week?: string; hint: Hint } {
    const box = event.currentTarget.getBoundingClientRect();
    const sky = event.currentTarget.querySelector(".stars")?.getBoundingClientRect();
    const folded = box.top < -box.height / 3;
    let closest: { star: Star; distance: number; x: number; y: number } | null = null;
    if (sky && !folded && !covered(event.clientX, event.clientY)) {
      for (const star of stars) {
        if (!visible.has(star.entry.key)) continue;
        const [x, y] = [sky.left + star.x * sky.width, sky.top + star.y * sky.height];
        const distance = Math.hypot(x - event.clientX, y - event.clientY);
        if (distance < Math.min(14, closest?.distance ?? 14) && !covered(x, y)) closest = { star, distance, x: x - box.left, y: y - box.top };
      }
    }
    if (closest) {
      const { star, x, y } = closest;
      const below = y < 80;
      return { star, hint: { x, y: y + (below ? 12 : -10), share: star.x, below, title: star.entry.game.title, detail: formatWhen(star.entry.release.when), games: shownDated } };
    }
    const x = event.clientX - box.left;
    const { from, to, games } = weekAround(addDays(line.start, Math.floor((x / box.width) * line.days)), shownDated, today);
    const names = [...games].sort((a, b) => b.game.views - a.game.views).slice(0, 3).map((entry) => entry.game.title);
    const top = heightAt(shown, x / box.width, peak) * box.height * 0.48;
    return {
      week: games.length ? from : undefined,
      hint: {
        x, y: folded ? box.height + 56 : box.height - top - 14, share: x / box.width, below: folded,
        title: games.length ? `${games.length} ${games.length === 1 ? "game" : "games"}` : "No games yet",
        detail: `${formatDayShort(from)} to ${formatDayShort(to)}`, names, games: shownDated,
      },
    };
  }

  function follow(event: React.MouseEvent<HTMLElement>) {
    const found = find(event);
    if (found.star) router.push(`/games/${found.star.entry.game.id}/`);
    else if (found.week) {
      const row = [...document.querySelectorAll<HTMLElement>("[data-day]")].find((r) => r.dataset.day! >= found.week!);
      row?.scrollIntoView({ block: "start" });
    } else setHint(found.hint); // an empty week has nowhere to go, and a tap has no pointer to show the note
  }

  // The mountains rise once, when the site opens, and not each time you come back to this page
  useEffect(() => {
    const timer = setTimeout(() => (document.documentElement.dataset.arrived = ""), 2500);
    return () => clearTimeout(timer);
  }, []);

  const busiest = line.months.reduce((best, id) => ((perMonth.get(id) ?? 0) > (perMonth.get(best) ?? 0) ? id : best));
  const start = along(today, line);

  return (
    <section
      ref={section}
      aria-label="The year at a glance"
      className="horizon"
      style={{ "--hue": skyHue(month, line.months), "--at": start, "--rise": heightAt(all, start, peak).toFixed(3), "--folded": 0, "--night": 0 } as React.CSSProperties}
    >
      <div
        className="sky"
        onPointerMove={(event) => event.pointerType === "mouse" && setHint(find(event)?.hint ?? null)}
        onPointerLeave={() => setHint(null)}
        onClick={follow}
      >
        <div className="sun rings" aria-hidden="true" />
        {mounted && (
          <svg className="stars" aria-hidden="true">
            {stars.map(({ entry, x, y, size }) => (
              <circle key={entry.key} cx={`${(x * 100).toFixed(2)}%`} cy={`${(y * 100).toFixed(2)}%`} r={size.toFixed(2)} opacity={visible.has(entry.key) ? Math.min(1, 0.3 + size * 0.3).toFixed(2) : 0.07} />
            ))}
          </svg>
        )}
        <div className="sun" aria-hidden="true" />

        <svg
          className="ridge"
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={shownDated.length ? `${shownDated.length} releases over the next year. The busiest month is ${formatMonth(`${busiest}-01`)}, with ${perMonth.get(busiest)}.` : "No releases with a date match."}
        >
          <defs>
            <linearGradient id="year" x1="0" x2="1">
              {line.months.map((id, i) => (
                <stop key={id} offset={(i + 0.5) / 12} style={{ ...tint(id), stopColor: "oklch(0.63 0.125 var(--hue))" } as React.CSSProperties} />
              ))}
            </linearGradient>
            <linearGradient id="ground" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0.35" stopColor="var(--color-ground)" stopOpacity="0" />
              <stop offset="1" stopColor="var(--color-ground)" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          {filtered && <path d={outline(all, peak)} fill="url(#year)" className="far" />}
          <path d={outline(shown, peak)} fill="url(#year)" />
          <path d={outline(shown, peak)} fill="url(#ground)" />
        </svg>

        <Flags flags={wide} heights={shown} peak={peak} className="max-md:hidden" />
        <Flags flags={narrow} heights={shown} peak={peak} className="md:hidden" />

      </div>

      {hint?.games === shownDated && (
        <div className={`hint ${hint.below ? "below" : ""}`} aria-hidden="true" style={{ left: hint.x, top: hint.y, "--shift": `${-hint.share * 100}%` } as React.CSSProperties}>
          <strong>{hint.title}</strong> <span>{hint.detail}</span>
          {hint.names?.map((name) => <div key={name}>{name}</div>)}
        </div>
      )}

      <nav aria-label="Months" className="months">
        {line.months.map((id) => {
          const count = perMonth.get(id) ?? 0;
          const first = `${id}-01`;
          const label = (
            <>
              <span className="max-md:sr-only">{formatMonthShort(first)}</span>
              <span className="md:hidden" aria-hidden="true">{formatMonthShort(first)[0]}</span>
              <small>{count || "–"}{count > 0 && <span className="max-md:sr-only"> {count === 1 ? "game" : "games"}</span>}</small>
            </>
          );
          return count ? (
            <a key={id} href={`#m-${id}`} style={tint(id)} aria-current={id === month ? "true" : undefined}>
              {label}
            </a>
          ) : (
            <span key={id} aria-hidden="true">{label}</span>
          );
        })}
      </nav>
    </section>
  );
}

/**
 * The month's hue, counted down from the first month without wrapping round at 0°, so the sky never
 * takes the long way round the colour wheel between September and October.
 */
function skyHue(month: string, months: string[]) {
  const first = 250 - 30 * (Number(months[0].slice(5)) - 1);
  const index = months.indexOf(month);
  return first - 30 * (index < 0 ? months.length - 1 : index);
}

/** Names on poles. Each is shorter than the one before, so no pole ever crosses a name. */
function Flags({ flags, heights, peak, className }: { flags: Flag[]; heights: number[]; peak: number; className: string }) {
  return (
    <div className={`flags ${className}`} aria-hidden="true">
      {flags.map(({ entry, at }, i) => (
        <div key={entry.key} className="flag" style={{ left: `${(at * 100).toFixed(2)}%`, "--x": at.toFixed(4), "--foot": heightAt(heights, at, peak).toFixed(3), "--step": flags.length - 1 - i, "--i": i } as React.CSSProperties}>
          <strong>{entry.game.title}</strong> {formatDayShort(entry.release.when)}
        </div>
      ))}
    </div>
  );
}
