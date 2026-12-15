"use client";

import { countdown, daysBetween } from "@/lib/when";
import { useToday } from "./use-client-value";

/** "In 93 days", counted from today where the visitor is */
export function Countdown({ day, builtOn }: { day: string; builtOn: string }) {
  const days = daysBetween(useToday(builtOn), day);
  return <>{days < 0 ? `Out since ${-days === 1 ? "yesterday" : `${-days} days ago`}` : days === 0 ? "Out today" : countdown(days)}</>;
}
