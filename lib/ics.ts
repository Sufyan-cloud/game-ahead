import type { CalendarGame } from "./calendar.ts";
import { hash } from "./random.ts";
import { site } from "./site.ts";
import { kinds, type Release } from "./types.ts";
import { addDays, precision } from "./when.ts";

/** One all-day event per release, in the iCalendar format that every calendar app reads (RFC 5545) */
export type Event = { game: Pick<CalendarGame, "id" | "title">; release: Pick<Release, "when" | "platforms" | "kind" | "region"> };

const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n");

/** Lines may hold 75 bytes at most. Longer ones continue on the next line, after a space. */
function fold(line: string) {
  const bytes = new TextEncoder();
  let out = "";
  let room = 75;
  for (const character of line) {
    const size = bytes.encode(character).length;
    if (size > room) {
      out += "\r\n ";
      room = 74;
    }
    out += character;
    room -= size;
  }
  return out;
}

const compact = (day: string) => day.replaceAll("-", "");

export function calendarFile(name: string, events: Event[], updated: string): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${site.name}//EN`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D",
    ...events.filter(({ release }) => precision(release.when) === "day").flatMap(({ game, release }) => {
      const { when, platforms, kind, region } = release;
      const about = [platforms.join(", "), kind && kind !== "new" ? kinds[kind] : "", region ?? ""].filter(Boolean).join(" · ");
      const url = `${site.url}/games/${game.id}/`;
      return [
        "BEGIN:VEVENT",
        // The date isn't part of the id, so when a release moves, the event moves with it
        `UID:${game.id}-${hash(`${platforms.join()}|${region ?? ""}`).toString(36)}@game-ahead`,
        `DTSTAMP:${compact(updated)}T000000Z`,
        `DTSTART;VALUE=DATE:${compact(when)}`,
        `DTEND;VALUE=DATE:${compact(addDays(when, 1))}`,
        `SUMMARY:${escape(game.title)}`,
        `DESCRIPTION:${escape(`${about}\n${url}`)}`,
        `URL:${url}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
