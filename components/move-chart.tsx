import { tint } from "@/lib/calendar";
import { mainGroup } from "@/lib/genres";
import { along, type Timeline } from "@/lib/horizon";
import type { Change, Game } from "@/lib/types";
import { formatDayShort, formatMonthShort, formatRough, precision, span, type When } from "@/lib/when";
import { Cover } from "./cover";
import { SoonLink } from "./soon-link";

export type Move = { game: Game; change: Change };

/**
 * How dates have changed, drawn along the months. A long bar means "some time in here" and a dot is
 * an exact day, so you can see a vague plan shrink to a date, or a date slide down the year.
 */
export function MoveChart({ moves, line, header = true }: { moves: Move[]; line: Timeline; header?: boolean }) {
  return (
    <div className="moves">
      {header && (
        <div className="moves-months" aria-hidden="true">
          {line.months.map((id) => (
            <span key={id} style={tint(id)}>
              <span className="max-md:hidden">{formatMonthShort(`${id}-01`)}</span>
              <span className="md:hidden">{formatMonthShort(`${id}-01`)[0]}</span>
            </span>
          ))}
        </div>
      )}
      <ul>
        {moves.map(({ game, change: { from, to } }) => {
          const [a, b] = [place(from, line), place(to, line)];
          const back = a && b && b.left + b.width < a.left;
          return (
            <li key={game.id} className="move tinted" style={tint(to)}>
              <Cover name={game.title} group={mainGroup(game.genres)} shape="square" className="move-art" />
              <div className="move-text">
                <SoonLink href={`/games/${game.id}/`} className="card-title">{game.title}</SoonLink>
                <p>
                  <b>{brief(to, line)}</b> <span className="text-soft">was {brief(from, line)}</span>
                </p>
              </div>
              <div className="track" aria-hidden="true">
                {a && <span className={`was ${a.shape ?? ""}`} style={at(a)} />}
                {a && (
                  <span
                    className={`path ${b ? "" : "lost"}`}
                    style={back ? at({ left: b.left + b.width, width: a.left - b.left - b.width }) : at({ left: a.left + a.width, width: Math.max(0, (b ? b.left : 1) - a.left - a.width) })}
                  />
                )}
                {b && <span className={`now ${b.shape ?? ""}`} style={at(b)} />}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Place = { left: number; width: number; shape?: "exact" | "beyond" };

/** Where a date sits on the timeline. Anything after its end is an arrow pointing off the chart. */
function place(when: When, line: Timeline): Place | null {
  const window = span(when);
  if (!window) return null;
  if (window.start > line.end) return { left: 1, width: 0, shape: "beyond" };
  if (precision(when) === "day") return { left: along(when, line), width: 0, shape: "exact" };
  const [from, to] = [along(window.start, line), along(window.end, line)];
  return { left: from, width: Math.max(0.012, to - from) };
}

const at = ({ left, width }: Place): React.CSSProperties => ({ left: `${(left * 100).toFixed(2)}%`, width: `${(width * 100).toFixed(2)}%` });

const brief = (when: When, line: Timeline) => (precision(when) === "day" && when <= line.end ? formatDayShort(when) : formatRough(when));
