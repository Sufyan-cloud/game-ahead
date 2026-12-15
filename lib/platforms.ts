/** Wikipedia's platform codes, as people would say them, and the tab each one belongs under. */
export const families = {
  pc: "PC",
  playstation: "PlayStation",
  xbox: "Xbox",
  nintendo: "Nintendo",
  mobile: "Mobile",
} as const;

export type Family = keyof typeof families;

const codes: Record<string, { label: string; family?: Family }> = {
  WIN: { label: "PC", family: "pc" },
  OSX: { label: "Mac", family: "pc" },
  LIN: { label: "Linux", family: "pc" },
  PS5: { label: "PS5", family: "playstation" },
  PS4: { label: "PS4", family: "playstation" },
  PSVR: { label: "PS VR", family: "playstation" },
  "XBX/S": { label: "Xbox Series", family: "xbox" },
  XBO: { label: "Xbox One", family: "xbox" },
  NS2: { label: "Switch 2", family: "nintendo" },
  NS: { label: "Switch", family: "nintendo" },
  IOS: { label: "iOS", family: "mobile" },
  DROID: { label: "Android", family: "mobile" },
  MOBI: { label: "Mobile", family: "mobile" },
  QUEST: { label: "Meta Quest" },
  "META VR GLASSES": { label: "Meta Quest" },
  LUNA: { label: "Amazon Luna" },
  TVOS: { label: "Apple TV" },
  GEN: { label: "Mega Drive" },
  SMS: { label: "Master System" },
  CONSOLES: { label: "Consoles" },
};

const order = [...new Set(Object.values(codes).map((c) => c.label))];
const familyOf = new Map(Object.values(codes).map((c) => [c.label, c.family]));

/**
 * Finds every platform mentioned in a table cell, such as "WIN, NS2, PS5" or "JP: NS2 WW: WIN".
 * Anything it doesn't know is returned separately, so the data step can report it.
 */
export function readPlatforms(text: string): { platforms: string[]; unknown: string[] } {
  const found = new Set<string>();
  const unknown: string[] = [];
  const words = text
    .replace(/\b(JP|WW|NA|EU|AS|KR|CN):/g, " ")
    .replace(/meta vr glasses/gi, "Quest")
    .split(/[\s,;.]+/)
    .filter(Boolean);
  for (const word of words) {
    const match = codes[word.toUpperCase()];
    if (match) found.add(match.label);
    else if (!/^(unknown|tba|—|n\/a)$/i.test(word)) unknown.push(word);
  }
  return { platforms: order.filter((label) => found.has(label)), unknown };
}

export const familiesOf = (platforms: string[]): Family[] => [
  ...new Set(platforms.flatMap((label) => familyOf.get(label) ?? [])),
];
