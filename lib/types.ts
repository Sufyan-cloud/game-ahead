import type { When } from "./when.ts";

/** What kind of release it is, in plain words (the lists say "Original", "Full release", …) */
export const kinds = {
  new: "New game",
  remake: "Remake",
  remaster: "Remaster",
  full: "Leaves early access",
  early: "Early access",
  expansion: "Expansion",
  collection: "Collection",
  port: "New platform",
  rerelease: "Re-release",
  episode: "New episode",
} as const;

export type Kind = keyof typeof kinds;

export type Source = { title: string; site: string; date?: string; url?: string };

export type Release = {
  when: When;
  /** Missing when the lists don't say */
  kind?: Kind;
  platforms: string[];
  /** Only set when it isn't a worldwide release */
  region?: string;
  source?: Source;
};

export type Game = {
  id: string;
  title: string;
  genres: string[];
  developers: string[];
  publishers: string[];
  /** Earliest first */
  releases: Release[];
  /** Only for games with a Wikipedia article of their own */
  article?: { title: string; summary: string; views: number };
};

export type ChangeKind =
  | "announced" // first time on the lists
  | "dated" // got an exact day
  | "later" // moved back
  | "sooner" // brought forward
  | "narrowed" // still vague, but less so
  | "undated"; // lost the date it had

export type Change = { id: string; kind: ChangeKind; from: When; to: When; weeksAgo: number };

export type Meta = {
  /** The day the lists were read */
  updated: string;
  lists: { title: string; revision: number }[];
};
