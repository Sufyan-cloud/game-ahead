# Game Ahead

A calendar of upcoming video games, drawn as a landscape. Peaks are busy weeks, and stars are games that don't have a date yet.

It began as a wireframe for an information architecture module on my MSc in Human-Computer Interaction Design. This is the working version.

## What it does

- **Calendar**: about 1,200 games. Filter by platform, genre or new releases only, or search ("horror games", "Capcom", "March"). Filters are kept in the address, so a view can be shared.
- **Game pages**: the release day inside its month, how the date has changed, every platform's release, and more games like it.
- **What's new**: the last four weeks of changes, drawn as vague plans shrinking to a date, or dates sliding down the year.
- **My list**: countdowns for the games you save. It points out dates that have moved since you last looked. The list is kept in your browser only.
- **Calendar files**: one per game, plus a feed per platform to follow from Google Calendar, Apple Calendar or Outlook.

## One rule for the visuals

**Colour tells you when, and shape tells you what.** Each month has its own hue, from blue winters through green springs to red autumns. Each genre has its own pattern. Games without a date stay silver until a date gives them a colour. All artwork is drawn in code, in [`components/cover-art.tsx`](components/cover-art.tsx).

## How it stays up to date

Every morning a GitHub Action runs [`scripts/update-data.ts`](scripts/update-data.ts):

1. It reads three of Wikipedia's release lists, as they are now and as they were 1, 2, 3 and 4 weeks ago. Comparing them shows which dates have moved. Of the last day's versions it picks the one that stood longest, so a moment of vandalism doesn't get through.
2. It adds introductions and page views from the games' own articles. Page views decide which games get a poster.
3. It checks the result. If too few games have dates, or the list has shrunk suddenly, it stops and the site stays as it was.
4. The site is built again as plain HTML and published.

## Built with

Next.js (static export), React, TypeScript, Tailwind CSS and Zustand. Vitest tests the dates, the parser, the search and the calendar files.

```sh
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # writes the site to out/
npm run data    # reads the lists again (about 10 minutes, to stay inside Wikipedia's limits)
```

Set `WIKIPEDIA_USER_AGENT` to a user agent with a contact link and `npm run data` may go faster, as [Wikipedia's rules](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) allow.

## Credits

Release dates, introductions and page views come from [Wikipedia](https://en.wikipedia.org/wiki/List_of_video_games_released_in_2027). The files in `data/` are adapted from it and shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Game names belong to their owners.

Designed and built by [Sufiyyan Panezai](https://sufyan-cloud.github.io/), with Claude Code as a coding assistant.
