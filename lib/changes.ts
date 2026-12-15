import type { ChangeKind } from "./types.ts";
import { formatRough, precision, span, type When } from "./when.ts";

/** What happened when one date replaced another */
export function changeKind(from: When, to: When): ChangeKind {
  const [before, after] = [span(from), span(to)];
  if (precision(to) === "day" && precision(from) !== "day") return "dated";
  if (!after) return "undated";
  if (!before) return "narrowed";
  if (precision(from) === "day" && precision(to) !== "day") return after.start > before.end ? "later" : "undated";
  if (after.end > before.end) return "later";
  return after.start >= before.start ? "narrowed" : "sooner";
}

/** The same, for someone who was waiting for that game */
export function describeMove(from: When, to: When): string {
  switch (changeKind(from, to)) {
    case "dated":
      return "It has a date now";
    case "later":
      return `Moved back from ${formatRough(from)}`;
    case "sooner":
      return `Brought forward from ${formatRough(from)}`;
    case "undated":
      return `It was ${formatRough(from)}, but not any more`;
    default:
      return `Narrowed down from ${formatRough(from)}`;
  }
}
