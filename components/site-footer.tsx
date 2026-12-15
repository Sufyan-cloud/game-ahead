import { meta } from "@/lib/games";
import { formatDay } from "@/lib/when";
import { Logo } from "./site-header";

const wikipedia = (title: string, revision: number) =>
  `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(title.replaceAll(" ", "_"))}&oldid=${revision}`;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line py-10 text-soft">
      <div className="mx-auto flex max-w-7xl flex-wrap gap-x-16 gap-y-6 px-4 sm:px-6">
        <p className="flex items-center gap-2.5 self-start font-bold text-text"><Logo className="h-6" /> Game Ahead</p>
        <div className="max-w-prose space-y-3">
          <p>
            Dates come from Wikipedia&rsquo;s lists of games for{" "}
            {meta.lists.map(({ title, revision }, i) => (
              <span key={title}>
                {i > 0 && (i === meta.lists.length - 1 ? " and " : ", ")}
                <a className="link" href={wikipedia(title, revision)}>{title.match(/\d{4}/)?.[0] ?? "later years"}</a>
              </span>
            ))}
            , checked on {formatDay(meta.updated)}. They are written by volunteers and shared under{" "}
            <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
          </p>
          <p>Game names belong to their owners. The artwork is drawn by this site, not by the games&rsquo; makers.</p>
        </div>
        <p>
          Designed and built by{" "}
          <a className="link" href="https://sufyan-cloud.github.io/">Sufiyyan Panezai</a>
        </p>
      </div>
    </footer>
  );
}
