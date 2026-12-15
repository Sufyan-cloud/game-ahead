"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False in the page's ready-made HTML, true once the browser has taken over */
export const useMounted = () => useSyncExternalStore(never, () => true, () => false);

const pad = (n: number) => String(n).padStart(2, "0");
function localDay() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Today where the visitor is. The ready-made HTML uses the day it was built, and this corrects it. */
export const useToday = (builtOn: string) => useSyncExternalStore(never, localDay, () => builtOn);
