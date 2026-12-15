/**
 * Release dates, as exact as they are known. Stored as short strings that sort and diff well:
 *
 *   "2027-01-07"   a day
 *   "2027-03"      a month
 *   "2027-Q1"      a quarter, or a pair of them: "2027-Q1/Q2"
 *   "2027"         a year
 *   ""             nothing announced
 *
 * A day here is a square on a calendar, not a moment in time. All the arithmetic is done in UTC,
 * so a visitor's time zone can never move a release to the day before.
 */
export type When = string;
export type Precision = "day" | "month" | "quarter" | "year" | "none";

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const lastDayOf = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function precision(when: When): Precision {
  if (when === "") return "none";
  if (when.length === 4) return "year";
  if (when.includes("Q")) return "quarter";
  return when.length === 7 ? "month" : "day";
}

/** The first and last day a release could fall on, or null when there's nothing to go on. */
export function span(when: When): { start: string; end: string } | null {
  if (when === "") return null;
  const year = Number(when.slice(0, 4));
  switch (precision(when)) {
    case "day":
      return { start: when, end: when };
    case "month": {
      const month = Number(when.slice(5));
      return { start: `${when}-01`, end: `${when}-${lastDayOf(year, month)}` };
    }
    case "quarter": {
      const quarters = [...when.matchAll(/Q(\d)/g)].map((m) => Number(m[1]));
      const lastMonth = Math.max(...quarters) * 3;
      return {
        start: `${year}-${pad(Math.min(...quarters) * 3 - 2)}-01`,
        end: `${year}-${pad(lastMonth)}-${lastDayOf(year, lastMonth)}`,
      };
    }
    default:
      return { start: `${year}-01-01`, end: `${year}-12-31` };
  }
}

export const addDays = (day: string, n: number) => toDay(toMs(day) + n * DAY_MS);
export const daysBetween = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY_MS);

/** Exact dates first; a vaguer date sorts after everything it could still overlap with. */
export function compareWhen(a: When, b: When): number {
  const key = (when: When) => {
    const s = span(when);
    return s ? `${s.end} ${precision(when) === "day" ? 0 : 1}` : "9999";
  };
  return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (day: string) => formatter.format(toMs(day));
};
export const formatDay = format({ day: "numeric", month: "long", year: "numeric" });
export const formatDayShort = format({ day: "numeric", month: "short" });
export const formatWeekday = format({ weekday: "long" });
export const formatMonth = format({ month: "long", year: "numeric" });
export const formatMonthName = format({ month: "long" });
export const formatMonthShort = format({ month: "short" });

/** "7 January 2027", "March 2027", "January to June 2027", "2027, no date yet", "No date yet" */
export function formatWhen(when: When): string {
  const s = span(when);
  if (!s) return "No date yet";
  switch (precision(when)) {
    case "day":
      return formatDay(s.start);
    case "month":
      return formatMonth(s.start);
    case "quarter":
      return `${formatMonthName(s.start)} to ${formatMonth(s.end)}`;
    default:
      return `${when}, no date yet`;
  }
}

/** The same for the middle of a sentence: "was 2027", "was no date" */
export const formatRough = (when: When) => (when === "" ? "no date" : precision(when) === "year" ? when : formatWhen(when));

/** "Today", "Tomorrow", "In 12 days", "3 days ago" */
export function countdown(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}
