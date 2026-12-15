import type { Metadata } from "next";
import { MyList } from "@/components/my-list";
import { toCalendarGame } from "@/lib/calendar";
import { games, meta } from "@/lib/games";

export const metadata: Metadata = { title: "My list", description: "The games you're waiting for, and how long is left." };

export default function MyListPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
      <h1 className="page-title">My list</h1>
      <MyList games={games.map(toCalendarGame)} builtOn={meta.updated} />
    </div>
  );
}
