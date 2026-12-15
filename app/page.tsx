import { Calendar } from "@/components/calendar";
import { toCalendarGame } from "@/lib/calendar";
import { games, meta } from "@/lib/games";

export default function Home() {
  return <Calendar games={games.map(toCalendarGame)} builtOn={meta.updated} />;
}
