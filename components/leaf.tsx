import Link from "next/link";
import { daysBetween, formatDay, formatMonth, formatMonthName, formatWeekday, precision, span } from "@/lib/when";
import { Countdown } from "./countdown";

type Props = { when: string; builtOn: string; /** Games per day, to show how busy the month is */ busy: Map<string, number> };

/** A page from a paper calendar: the release day, and the month around it */
export function Leaf({ when, builtOn, busy }: Props) {
  const exact = precision(when);
  if (exact !== "day") {
    const window = span(when);
    const big = exact === "none" ? "Some day" : exact === "year" ? when : exact === "month" ? formatMonthName(window!.start) : `${formatMonthName(window!.start)} to ${formatMonthName(window!.end)}`;
    return (
      <div className="leaf">
        <p className="leaf-band">{exact === "month" || exact === "quarter" ? when.slice(0, 4) : "No date yet"}</p>
        <p className={`leaf-words ${big.length > 12 ? "long" : ""}`}>{big}</p>
        <p className="pb-5">{exact === "month" ? "No day yet" : exact === "none" ? "It’s on the way, but nobody has said when" : "Waiting for an exact date"}</p>
      </div>
    );
  }
  return (
    <div className="leaf">
      <p className="leaf-band">{formatMonth(when)}</p>
      <p className="leaf-day">{Number(when.slice(8))}</p>
      <p className="pb-4"><b>{formatWeekday(when)}</b> · <Countdown day={when} builtOn={builtOn} /></p>
      <MonthGrid when={when} busy={busy} />
    </div>
  );
}

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function MonthGrid({ when, busy }: Pick<Props, "when" | "busy">) {
  const { start, end } = span(when.slice(0, 7))!;
  const before = weekdays.indexOf(formatWeekday(start));
  const days = Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => `${when.slice(0, 7)}-${String(i + 1).padStart(2, "0")}`);
  const cells = [...Array<null>(before).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return (
    <table className="leaf-month">
      <caption className="sr-only">Other games out in {formatMonth(when)}</caption>
      <thead>
        <tr>{weekdays.map((name) => <th key={name} scope="col"><abbr title={name}>{name[0]}</abbr></th>)}</tr>
      </thead>
      <tbody>
        {weeks.map((week, i) => (
          <tr key={i}>
            {week.map((day, j) => {
              if (!day) return <td key={j} />;
              const count = busy.get(day) ?? 0;
              const number = Number(day.slice(8));
              return (
                <td key={j} aria-current={day === when ? "date" : undefined}>
                  {count ? (
                    <Link href={`/#d-${day}`} prefetch={false} style={{ "--busy": Math.min(1, 0.2 + count * 0.11) } as React.CSSProperties} aria-label={`${formatDay(day)}, ${count} ${count === 1 ? "game" : "games"}`}>
                      {number}
                    </Link>
                  ) : (
                    <span>{number}</span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
