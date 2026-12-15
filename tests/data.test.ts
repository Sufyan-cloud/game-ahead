import { describe, expect, it } from "vitest";
import { buildGames, compareGames, isAbout, summarise } from "../scripts/games.ts";
import { parseList, readCompanies, readWhen } from "../scripts/parse-list.ts";

const page = (rows: string, heading = "January–March") => `
  <div class="mw-heading"><h2>${heading}</h2></div>
  <table class="wikitable"><tbody>
    <tr><th>Release date</th><th>Title</th><th>Platform</th><th>Type</th><th>Genre</th><th>Developer</th><th>Publisher</th><th>Ref.</th></tr>
    ${rows}
  </tbody></table>
  <ol><li id="cite_note-1"><cite>"<a class="external" href="http://www.gematsu.com/a">Duskbloods dated</a>" (December 10, 2026). <i>Gematsu</i></cite></li></ol>`;

const ref = `<sup class="reference"><a href="#cite_note-1">[1]</a></sup>`;

describe("reading a release list", () => {
  it("reads a row, with its article and its source", () => {
    const { rows, problems } = parseList(page(`<tr><td>March 18</td><td><i><a href="/wiki/The_Duskbloods">The Duskbloods</a></i></td><td>NS2</td><td>Original</td><td>Action</td><td>FromSoftware</td><td>Nintendo</td><td>${ref}</td></tr>`), 2027);
    expect(problems).toEqual([]);
    expect(rows[0]).toMatchObject({
      title: "The Duskbloods", when: "2027-03-18", kind: "new", platforms: ["Switch 2"], genres: ["Action"], developers: ["FromSoftware"], publishers: ["Nintendo"], articleTitle: "The Duskbloods",
      source: { title: "Duskbloods dated", site: "Gematsu", date: "2026-12-10", url: "https://www.gematsu.com/a" },
    });
  });

  it("shares a cell between the rows it spans", () => {
    const { rows } = parseList(page(`
      <tr><td rowspan="2">March 4</td><td>One</td><td>WIN</td><td>Port</td><td>RPG</td><td colspan="2">Studio</td><td></td></tr>
      <tr><td>Two (JP)</td><td>PS5, XBX/S</td><td>Original</td><td>Action</td><td>A</td><td>B</td><td></td></tr>`), 2027);
    expect(rows.map(({ title, when, region, developers, publishers }) => ({ title, when, region, developers, publishers }))).toEqual([
      { title: "One", when: "2027-03-04", region: undefined, developers: ["Studio"], publishers: ["Studio"] },
      { title: "Two", when: "2027-03-04", region: "Japan", developers: ["A"], publishers: ["B"] },
    ]);
  });

  it("reports what it can't read instead of guessing", () => {
    const { rows, problems } = parseList(page(`<tr><td>Springtime</td><td>Odd One</td><td>WIN, ZX81</td><td>Original</td><td>Gardening noir</td><td>A</td><td>B</td><td></td></tr>`), 2027);
    expect(rows[0]).toMatchObject({ when: "2027", platforms: ["PC"], genres: [] });
    expect(problems).toHaveLength(3);
  });

  it("doesn't take a link to the series for the game's own article", () => {
    const { rows } = parseList(page(`<tr><td>March 18</td><td><a href="/wiki/Ace_Attorney">Ace Attorney</a>: Next Chapter</td><td>NS2</td><td>Original</td><td>Adventure</td><td>Capcom</td><td>Capcom</td><td></td></tr>`), 2027);
    expect(rows[0].articleTitle).toBeUndefined();
  });

  it("reads every way the lists write a date", () => {
    expect(["January 7", "March", "Q1/Q2", "Unknown", "TBA", "January 7, 2028"].map((text) => readWhen(text, 2027))).toEqual(["2027-01-07", "2027-03", "2027-Q1/Q2", "2027", "2027", "2028-01-07"]);
    expect(readWhen("Springtime", 2027)).toBeNull();
    expect(readWhen("January 7", null)).toBe("");
  });

  it("keeps company names whole", () => {
    expect(readCompanies("Claymore Game Studios, Engine Software")).toEqual(["Claymore Game Studios", "Engine Software"]);
    expect(readCompanies("Konami Digital, Inc.")).toEqual(["Konami Digital, Inc."]);
  });
});

const row = (title: string, when: string, platforms = ["PC"]) => ({ title, when, platforms, genres: [], developers: ["A"], publishers: [] });

describe("putting games together", () => {
  it("joins a game's releases, earliest first", () => {
    const [game, ...rest] = buildGames([row("Héros!", "2027-05-01", ["PS5"]), row("Heros", "2027-03-01")]);
    expect(rest).toEqual([]);
    expect(game).toMatchObject({ id: "heros", releases: [{ when: "2027-03-01" }, { when: "2027-05-01" }] });
  });

  it("spots games that are new, dated or moved, and ignores the rest", () => {
    const before = buildGames([row("Stays", "2027-03-01"), row("Slips", "2027-03-01"), row("Dated", "2027")]);
    const after = buildGames([row("Stays", "2027-03-01"), row("Slips", "2027-04-01"), row("Dated", "2027-05-01"), row("Added", "2028")]);
    expect(compareGames(before, after, 0).map(({ id, kind }) => [id, kind])).toEqual([["slips", "later"], ["dated", "dated"], ["added", "announced"]]);
  });

  it("only takes an article that is about this game", () => {
    expect(isAbout("Skate (upcoming video game)", "skate.")).toBe(true);
    expect(isAbout("Ace Attorney", "Ace Attorney: Next Chapter")).toBe(false);
  });

  it("shortens an introduction to a few sentences", () => {
    expect(summarise("Judas (pronounced /dʒ/) is an upcoming game. It is set in space.")).toBe("Judas is an upcoming game. It is set in space.");
    expect(summarise("Capcom is a company based in Osaka.")).toBeNull();
  });
});
