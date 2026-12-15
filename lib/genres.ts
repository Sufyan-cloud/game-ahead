/**
 * The release lists use about 130 genre names, with abbreviations and typos. Visitors get 18 plain
 * groups to filter by, while each game keeps its own exact genres on its page.
 */
export const groups = {
  action: "Action",
  adventure: "Adventure",
  rpg: "Role-playing",
  shooter: "Shooter",
  horror: "Horror",
  platformer: "Platformer",
  puzzle: "Puzzle",
  strategy: "Strategy",
  simulation: "Simulation",
  cosy: "Cosy & life sim",
  survival: "Survival",
  roguelike: "Roguelike",
  story: "Visual novel",
  cards: "Cards & board",
  fighting: "Fighting",
  racing: "Racing",
  sports: "Sports",
  party: "Party & music",
} as const;

export type Group = keyof typeof groups;

/** Lower-case name in the lists → [label to show, groups it belongs to] */
const genres: Record<string, [label: string, ...groups: Group[]]> = {
  "4x": ["4X strategy", "strategy"],
  action: ["Action", "action"],
  "action rpg": ["Action RPG", "rpg", "action"],
  "action-adventure": ["Action-adventure", "action", "adventure"],
  adventure: ["Adventure", "adventure"],
  "auto battler": ["Auto battler", "strategy"],
  "battle royale": ["Battle royale", "shooter"],
  brawler: ["Beat 'em up", "fighting", "action"],
  "bullet heaven": ["Bullet heaven", "action"],
  "bullet hell": ["Bullet hell", "shooter"],
  "business sim": ["Business sim", "simulation"],
  card: ["Card game", "cards"],
  casual: ["Casual", "cosy"],
  "cinematic platformer": ["Cinematic platformer", "platformer"],
  "city builder": ["City builder", "simulation", "strategy"],
  cms: ["Management sim", "simulation"],
  cooking: ["Cooking", "simulation"],
  cozy: ["Cosy", "cosy"],
  "dating sim": ["Dating sim", "story"],
  dccg: ["Digital card game", "cards"],
  "deck building": ["Deck builder", "cards"],
  "digital tabletop": ["Digital tabletop", "cards"],
  "dungeon crawl": ["Dungeon crawler", "rpg"],
  "extraction shooter": ["Extraction shooter", "shooter"],
  "factory sim": ["Factory sim", "simulation"],
  farming: ["Farming", "cosy", "simulation"],
  fighting: ["Fighting", "fighting"],
  fishing: ["Fishing", "cosy", "simulation"],
  fitness: ["Fitness", "sports"],
  fps: ["First-person shooter", "shooter"],
  "god game": ["God game", "strategy", "simulation"],
  "government sim": ["Government sim", "simulation", "strategy"],
  "grand strategy": ["Grand strategy", "strategy"],
  "graphic adventure": ["Graphic adventure", "adventure"],
  "hack and slash": ["Hack and slash", "action"],
  "hero shooter": ["Hero shooter", "shooter"],
  "hidden object": ["Hidden object", "puzzle"],
  horror: ["Horror", "horror"],
  "immersive sim": ["Immersive sim", "action", "adventure"],
  "interactive film": ["Interactive film", "story", "adventure"],
  "life sim": ["Life sim", "cosy", "simulation"],
  "looter shooter": ["Looter shooter", "shooter"],
  maze: ["Maze", "puzzle"],
  metroidvania: ["Metroidvania", "platformer", "adventure"],
  minigame: ["Minigames", "party"],
  mmo: ["MMO", "rpg"],
  mmorpg: ["MMORPG", "rpg"],
  moba: ["MOBA", "strategy"],
  "monster tamer": ["Monster taming", "rpg"],
  music: ["Music", "party"],
  "narrative adventure": ["Narrative adventure", "adventure", "story"],
  otome: ["Otome", "story"],
  party: ["Party", "party"],
  pca: ["Point and click", "adventure"],
  photography: ["Photography", "cosy"],
  pinball: ["Pinball", "party"],
  "platform fighter": ["Platform fighter", "fighting"],
  platformer: ["Platformer", "platformer"],
  puzzle: ["Puzzle", "puzzle"],
  "puzzle-platformer": ["Puzzle platformer", "platformer", "puzzle"],
  racing: ["Racing", "racing"],
  "raising sim": ["Raising sim", "cosy", "simulation"],
  rhythm: ["Rhythm", "party"],
  roguelike: ["Roguelike", "roguelike"],
  roguelite: ["Roguelite", "roguelike"],
  rpg: ["RPG", "rpg"],
  rts: ["Real-time strategy", "strategy"],
  rtt: ["Real-time tactics", "strategy"],
  "run and gun": ["Run and gun", "shooter", "action"],
  sandbox: ["Sandbox", "simulation"],
  "scrolling shooter": ["Scrolling shooter", "shooter"],
  "shoot 'em up": ["Shoot 'em up", "shooter"],
  shooter: ["Shooter", "shooter"],
  "fixed shooter": ["Fixed shooter", "shooter"],
  simulation: ["Simulation", "simulation"],
  "social deduction": ["Social deduction", "party"],
  "social sim": ["Social sim", "cosy", "simulation"],
  soulslike: ["Soulslike", "rpg", "action"],
  "space trading and combat": ["Space trading", "simulation"],
  sports: ["Sports", "sports"],
  "sports management": ["Sports management", "sports", "simulation"],
  stealth: ["Stealth", "action"],
  strategy: ["Strategy", "strategy"],
  survival: ["Survival", "survival"],
  "survival horror": ["Survival horror", "horror", "survival"],
  "tactical rpg": ["Tactical RPG", "rpg", "strategy"],
  "tactical shooter": ["Tactical shooter", "shooter"],
  tbs: ["Turn-based strategy", "strategy"],
  tbt: ["Turn-based tactics", "strategy"],
  "text adventure": ["Text adventure", "story", "adventure"],
  "tile matching": ["Tile matching", "puzzle"],
  "tower defense": ["Tower defence", "strategy"],
  tps: ["Third-person shooter", "shooter"],
  "vehicle sim": ["Vehicle sim", "simulation", "racing"],
  "vehicular combat": ["Vehicular combat", "racing", "action"],
  "virtual pet": ["Virtual pet", "cosy"],
  "visual novel": ["Visual novel", "story"],
};

/** Typos and other spellings seen in the lists */
const aliases: Record<string, string> = {
  "action adventure": "action-adventure",
  "beat 'em up": "brawler",
  deckbuilder: "deck building",
  "fps/tps": "shooter",
  "imersive sim": "immersive sim",
  "role-playing": "rpg",
  rougelike: "roguelike",
  rouglike: "roguelike",
  rougelite: "roguelite",
  rythem: "rhythm",
  "shoot' em up": "shoot 'em up",
  "tactical role-playing": "tactical rpg",
};

const groupsOf = new Map(Object.values(genres).map(([label, ...g]) => [label, g]));

/** Reads a cell such as "Rougelike, TPS" or "Sports (golf)" into tidy labels. */
export function readGenres(text: string): { genres: string[]; unknown: string[] } {
  const found: string[] = [];
  const unknown: string[] = [];
  for (const part of text.replace(/[’‘]/g, "'").split(",")) {
    const name = part.trim().toLowerCase();
    if (!name || /^(unknown|tba|—|n\/a|—n\/a)$/.test(name)) continue;
    // "Horror (psych)" is horror; the detail in brackets is too fine to be useful here
    const base = name.replace(/\s*\(.*\)$/, "");
    const entry = genres[aliases[base] ?? base];
    if (entry) found.push(entry[0]);
    else unknown.push(part.trim());
  }
  return { genres: [...new Set(found)], unknown };
}

export const genreGroups = (labels: string[]): Group[] => [
  ...new Set(labels.flatMap((label) => groupsOf.get(label) ?? [])),
];

/** Most telling first. A cosy horror game should look like horror. */
const byCharacter: Group[] = [
  "horror", "racing", "sports", "party", "fighting", "cards", "puzzle", "platformer", "shooter",
  "cosy", "strategy", "simulation", "survival", "roguelike", "story", "rpg", "action", "adventure",
];

/** The one group that decides which artwork a game's cover gets. */
export function mainGroup(labels: string[]): Group {
  const own = genreGroups(labels);
  return byCharacter.find((group) => own.includes(group)) ?? "adventure";
}
