"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { When } from "./when.ts";

/**
 * Saved games, kept in this browser. `when` is the date each game had when its owner last looked,
 * so the list can point out the ones that have moved since.
 */
export type Saved = { title: string; when: When; savedOn: string };

type MyList = {
  games: Record<string, Saved>;
  save: (id: string, game: Saved) => void;
  remove: (id: string) => void;
  /** The owner has seen a game's new date */
  seen: (id: string, when: When) => void;
};

export const useMyList = create<MyList>()(
  persist(
    (set) => ({
      games: {},
      save: (id, game) => set(({ games }) => ({ games: { ...games, [id]: game } })),
      remove: (id) => set(({ games }) => ({ games: Object.fromEntries(Object.entries(games).filter(([key]) => key !== id)) })),
      seen: (id, when) => set(({ games }) => (games[id] ? { games: { ...games, [id]: { ...games[id], when } } } : {})),
    }),
    { name: "game-ahead:my-list", version: 1, partialize: ({ games }) => ({ games }) },
  ),
);

// Keep other open tabs in step
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === "game-ahead:my-list") void useMyList.persist.rehydrate();
  });
}
