import type { Metadata } from "next";
import { SoonLink } from "@/components/soon-link";
import { tint } from "@/lib/calendar";

export const metadata: Metadata = { title: "Not on the calendar" };

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-7xl justify-items-center px-4 pt-28 text-center">
      <div className="leaf tinted w-full max-w-sm -rotate-3" style={tint("2027-01")}>
        <p className="leaf-band">Page not found</p>
        <h1 className="leaf-words">Not on the calendar</h1>
        <p className="px-6 pb-7">Games leave the calendar a month after they come out.</p>
      </div>
      <SoonLink href="/" className="button-main mt-12">See what&rsquo;s coming</SoonLink>
    </div>
  );
}
