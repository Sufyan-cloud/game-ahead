import { groups, type Group } from "@/lib/genres";
import { seeded } from "@/lib/random";

/*
 * Shape tells you what. One long strip of artwork per genre, all in one file that the browser loads
 * once (app/art.svg). Each game's cover is a window onto its genre's strip, at a spot picked from
 * the game's name: see cover.tsx.
 */
export const STRIP = { width: 640, height: 120 };
const { width: W, height: H } = STRIP;

const back = "var(--tint-low)";
const mid = "var(--tint-mid)";
const high = "var(--tint-high)";
const tones = [back, mid, high];

type Random = () => number;
const times = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
const between = (random: Random, low: number, high: number) => low + random() * (high - low);
const pick = <T,>(random: Random, items: T[]) => items[Math.floor(random() * items.length)];
const r = (n: number) => Math.round(n * 10) / 10;
const points = (list: [number, number][]) => list.map(([x, y]) => `${r(x)},${r(y)}`).join(" ");

/** A skyline of hills: smooth when `curve` is true, pointed peaks when not */
function ridge(random: Random, base: number, rise: number, step: number, curve: boolean) {
  const tops = times(Math.ceil(W / step) + 2, (i) => [i * step - step / 2, base - rise * (0.35 + 0.65 * random())] as const);
  let d = `M${-step},${H}`;
  tops.forEach(([x, y], i) => {
    if (curve) {
      const [px, py] = i ? tops[i - 1] : [x - step, y];
      d += i ? ` C${r(px + step / 2)},${r(py)} ${r(x - step / 2)},${r(y)} ${r(x)},${r(y)}` : ` L${r(x)},${r(y)}`;
    } else {
      d += ` L${r(x)},${r(y)} L${r(x + step / 2)},${r(base - rise * 0.12 * random())}`;
    }
  });
  return `${d} V${H} Z`;
}

const art: Record<Group, (random: Random) => React.ReactNode> = {
  // Slashes
  action: (random) => {
    let x = -40;
    return times(26, (i) => {
      const w = between(random, 6, 30);
      const at = x;
      x += w + between(random, 4, 16);
      return <path key={i} d={`M${r(at)},${H} l52,${-H} h${r(w)} l-52,${H} z`} fill={pick(random, tones)} />;
    });
  },
  // Peaks under a low sun
  adventure: (random) => (
    <>
      {times(4, (i) => <circle key={i} cx={80 + i * 160} cy={between(random, 34, 48)} r={17} fill={high} />)}
      <path d={ridge(random, 96, 62, 46, false)} fill={mid} />
      <path d={ridge(random, 122, 58, 62, false)} fill={back} />
    </>
  ),
  // Cut gems
  rpg: (random) =>
    times(11, (i) => {
      const [x, s, y] = [i * 60 + 22, between(random, 24, 40), between(random, 46, 74)];
      const [l, rr, t, b] = [x - s * 0.8, x + s * 0.8, y - s, y + s * 1.15];
      const girdle = y - s * 0.28;
      return (
        <g key={i}>
          <polygon points={points([[x, t], [l, girdle], [x, girdle + s * 0.22]])} fill={high} />
          <polygon points={points([[x, t], [rr, girdle], [x, girdle + s * 0.22]])} fill={mid} />
          <polygon points={points([[l, girdle], [x, girdle + s * 0.22], [x, b]])} fill={mid} />
          <polygon points={points([[rr, girdle], [x, girdle + s * 0.22], [x, b]])} fill={back} />
        </g>
      );
    }),
  // Sights
  shooter: (random) =>
    times(6, (i) => {
      const [x, y, s] = [i * 112 + 36, between(random, 46, 74), between(random, 34, 46)];
      return (
        <g key={i} fill="none" stroke={mid} strokeWidth={5}>
          <circle cx={x} cy={y} r={s} stroke={back} strokeWidth={9} />
          <circle cx={x} cy={y} r={s * 0.56} />
          <path d={`M${r(x - s - 12)},${r(y)} h${r(s * 0.8)} M${r(x + s + 12)},${r(y)} h${r(-s * 0.8)} M${r(x)},${r(y - s - 12)} v${r(s * 0.8)} M${r(x)},${r(y + s + 12)} v${r(-s * 0.8)}`} stroke={high} strokeWidth={4} />
          <circle cx={x} cy={y} r={4.5} fill={high} stroke="none" />
        </g>
      );
    }),
  // Something is watching between the teeth
  horror: (random) => {
    const teeth = (top: boolean) => {
      let x = -10;
      let d = `M-10,${top ? 0 : H}`;
      while (x < W + 10) {
        const w = between(random, 13, 26);
        const reach = between(random, 18, 44);
        d += ` L${r(x + w / 2)},${r(top ? reach : H - reach)} L${r(x + w)},${top ? 0 : H}`;
        x += w;
      }
      return `${d} Z`;
    };
    return (
      <>
        {times(7, (i) => {
          const [x, y] = [i * 92 + between(random, 24, 50), between(random, 56, 66)];
          return (
            <g key={i} fill={high}>
              <path d={`M${r(x - 17)},${r(y - 5)} q9,-1 14,7 q-10,4 -14,-7 z`} />
              <path d={`M${r(x + 17)},${r(y - 5)} q-9,-1 -14,7 q10,4 14,-7 z`} />
            </g>
          );
        })}
        <path d={teeth(true)} fill={back} />
        <path d={teeth(false)} fill={mid} />
      </>
    );
  },
  // Ledges and coins
  platformer: (random) => {
    let level = 3;
    return times(20, (i) => {
      level = Math.max(1, Math.min(4, level + pick(random, [-1, -1, 1, 1, 2, -2])));
      const y = H - 14 - level * 15;
      return (
        <g key={i}>
          <rect x={i * 32} y={y} width={32.5} height={H - y} fill={back} />
          <rect x={i * 32} y={y} width={32.5} height={7} fill={mid} />
          {i % 5 === 2 && <rect x={i * 32 - 12} y={22} width={56} height={9} rx={2} fill={mid} />}
          {(random() > 0.4 || i % 5 === 2) && <circle cx={i * 32 + 16} cy={i % 5 === 2 ? 11 : y - 16} r={6.5} fill={high} />}
        </g>
      );
    });
  },
  // Quarter-circle tiles
  puzzle: (random) =>
    times(16 * 3, (i) => {
      const [x, y, s] = [(i % 16) * 40, Math.floor(i / 16) * 40, 40];
      const corner = Math.floor(random() * 4);
      const d = [`M${x},${y} h${s} a${s},${s} 0 0 1 ${-s},${s} z`, `M${x + s},${y} v${s} a${s},${s} 0 0 1 ${-s},${-s} z`, `M${x + s},${y + s} h${-s} a${s},${s} 0 0 1 ${s},${-s} z`, `M${x},${y + s} v${-s} a${s},${s} 0 0 1 ${s},${s} z`][corner];
      return <path key={i} d={d} fill={pick(random, [back, back, mid, high])} />;
    }),
  // A map of hexes
  strategy: (random) => {
    const s = 19;
    return times(21 * 5, (i) => {
      const [col, row] = [i % 21, Math.floor(i / 21)];
      const [x, y] = [col * s * 1.74 + (row % 2) * s * 0.87, row * s * 1.5 + 8];
      const fill = random();
      const hex = points(times(6, (k) => [x + (s - 1.6) * Math.sin((k * Math.PI) / 3), y + (s - 1.6) * Math.cos((k * Math.PI) / 3)] as [number, number]));
      return <polygon key={i} points={hex} fill={fill > 0.86 ? high : fill > 0.62 ? mid : fill > 0.22 ? back : "none"} stroke={back} strokeWidth={1} />;
    });
  },
  // A town with the lights on
  simulation: (random) => {
    let x = 0;
    return times(24, (i) => {
      const [w, h, at] = [between(random, 20, 36), between(random, 34, 96), x];
      x += w + 2;
      const columns = Math.floor((w - 6) / 8);
      return (
        <g key={i}>
          <rect x={r(at)} y={r(H - h)} width={r(w)} height={r(h)} fill={i % 2 ? back : mid} />
          {times(columns * Math.floor((h - 8) / 12), (k) => random() > 0.55 && <rect key={k} x={r(at + 5 + (k % columns) * 8)} y={r(H - h + 8 + Math.floor(k / columns) * 12)} width={4} height={6} fill={high} />)}
        </g>
      );
    });
  },
  // Round trees, small houses, soft hills
  cosy: (random) => (
    <>
      {times(4, (i) => <circle key={i} cx={40 + i * 160} cy={30} r={14} fill={high} />)}
      <path d={ridge(random, 100, 46, 92, true)} fill={back} />
      {times(16, (i) => {
        const x = i * 41 + between(random, 4, 16);
        return i % 3 === 1 ? (
          <g key={i}>
            <path d={`M${r(x - 13)},88 l13,-14 l13,14 z`} fill={high} />
            <rect x={r(x - 9)} y={88} width={18} height={18} fill={mid} />
          </g>
        ) : (
          <g key={i}>
            <rect x={r(x - 1.5)} y={84} width={3} height={22} fill={mid} />
            <circle cx={r(x)} cy={r(between(random, 72, 82))} r={r(between(random, 9, 13))} fill={mid} />
          </g>
        );
      })}
      <path d={ridge(random, 124, 26, 110, true)} fill={back} />
    </>
  ),
  // Pines by moonlight
  survival: (random) => {
    const pines = (n: number, base: number, size: number, fill: string) =>
      times(n, (i) => {
        const [x, h] = [(i + 0.5) * (W / n) + between(random, -8, 8), size * between(random, 0.75, 1.15)];
        return <path key={`${fill}${i}`} d={`M${r(x)},${r(base - h)} l${r(h * 0.2)},${r(h * 0.36)} h${r(-h * 0.09)} l${r(h * 0.18)},${r(h * 0.34)} h${r(-h * 0.1)} l${r(h * 0.18)},${r(h * 0.36)} h${r(-h * 0.74)} l${r(h * 0.18)},${r(-h * 0.36)} h${r(-h * 0.1)} l${r(h * 0.18)},${r(-h * 0.34)} h${r(-h * 0.09)} z`} fill={fill} />;
      });
    return (
      <>
        {times(4, (i) => <circle key={i} cx={100 + i * 160} cy={32} r={15} fill={high} />)}
        {pines(22, 112, 66, mid)}
        {pines(17, 128, 74, back)}
      </>
    );
  },
  // Rooms and corridors
  roguelike: (random) =>
    times(14 * 3, (i) => {
      const [col, row] = [i % 14, Math.floor(i / 14)];
      const [x, y, s] = [col * 46 + 24, row * 42 + 18, between(random, 17, 28)];
      const look = random();
      return (
        <g key={i}>
          {random() > 0.3 && <rect x={x} y={y - 3} width={46} height={6} fill={back} />}
          {random() > 0.45 && <rect x={x - 3} y={y} width={6} height={42} fill={back} />}
          <rect x={r(x - s / 2)} y={r(y - s / 2)} width={r(s)} height={r(s)} rx={2} fill={look > 0.86 ? high : look > 0.45 ? mid : back} />
        </g>
      );
    }),
  // Conversations
  story: (random) =>
    times(13, (i) => {
      const [w, h] = [between(random, 52, 84), between(random, 26, 36)];
      const [x, y] = [i * 50 - 10, (i % 3) * 36 + between(random, 4, 12)];
      const flip = random() > 0.5;
      return (
        <g key={i}>
          <rect x={r(x)} y={r(y)} width={r(w)} height={r(h)} rx={r(h / 2)} fill={tones[i % 3]} />
          <path d={`M${r(flip ? x + 14 : x + w - 14)},${r(y + h - 8)} v18 l${flip ? 16 : -16},-12 z`} fill={tones[i % 3]} />
        </g>
      );
    }),
  // A hand of cards
  cards: (random) =>
    times(15, (i) => {
      const [x, y, turn] = [i * 45 + 8, between(random, 52, 70), between(random, -24, 24)];
      return (
        <g key={i} transform={`translate(${r(x)} ${r(y)}) rotate(${r(turn)})`}>
          <rect x={-22} y={-32} width={44} height={64} rx={6} fill={tones[i % 3]} stroke="var(--tint-back)" strokeWidth={2.5} />
          <path d="M0,-11 l8,11 l-8,11 l-8,-11 z" fill={i % 3 === 2 ? back : "var(--tint-back)"} />
        </g>
      );
    }),
  // Impacts
  fighting: (random) =>
    times(7, (i) => {
      const [x, y, s, spikes] = [i * 98 + 30, between(random, 42, 78), between(random, 42, 60), 9 + Math.floor(random() * 4)];
      const star = (scale: number) => points(times(spikes * 2, (k) => {
        const [angle, reach] = [(k * Math.PI) / spikes, s * scale * (k % 2 ? 0.48 : 0.8 + 0.2 * Math.sin(k * 7 + i))];
        return [x + reach * Math.cos(angle), y + reach * Math.sin(angle)] as [number, number];
      }));
      return (
        <g key={i}>
          <polygon points={star(1)} fill={back} />
          <polygon points={star(0.68)} fill={mid} />
          <polygon points={star(0.36)} fill={high} />
        </g>
      );
    }),
  // Bends in the road
  racing: () => {
    const road = (dy: number) => `M-40,${58 + dy} C60,${-30 + dy} 120,${-30 + dy} 180,${58 + dy} S300,${146 + dy} 360,${58 + dy} S480,${-30 + dy} 540,${58 + dy} S640,${146 + dy} 700,${58 + dy}`;
    return (
      <g fill="none" strokeLinecap="butt">
        <path d={road(0)} stroke={back} strokeWidth={58} />
        <path d={road(-24)} stroke={mid} strokeWidth={5} />
        <path d={road(24)} stroke={mid} strokeWidth={5} />
        <path d={road(0)} stroke={high} strokeWidth={4} strokeDasharray="18 14" />
      </g>
    );
  },
  // Pitch markings and a ball
  sports: (random) => (
    <>
      {times(16, (i) => i % 2 === 0 && <rect key={i} x={i * 40} y={0} width={40} height={H} fill={back} opacity={0.55} />)}
      <g fill="none" stroke={mid} strokeWidth={4}>
        <path d={`M0,14 H${W} M0,106 H${W}`} />
        {times(4, (i) => (
          <g key={i}>
            <path d={`M${80 + i * 160},14 V106`} />
            <circle cx={80 + i * 160} cy={60} r={26} />
            <rect x={148 + i * 160} y={34} width={24} height={52} />
          </g>
        ))}
      </g>
      {times(5, (i) => <circle key={i} cx={r(30 + i * 138 + between(random, 0, 40))} cy={r(between(random, 34, 84))} r={10} fill={high} />)}
    </>
  ),
  // Sound levels and confetti
  party: (random) => (
    <>
      {times(40, (i) => {
        const h = 16 + 74 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.23)) * between(random, 0.7, 1);
        return <rect key={i} x={i * 16 + 2} y={r(H - h)} width={11} height={r(h)} rx={2} fill={i % 3 ? back : mid} />;
      })}
      {times(34, (i) => (
        <rect key={i} x={0} y={0} width={9} height={5} rx={1} fill={pick(random, [mid, high])} transform={`translate(${r(between(random, 0, W))} ${r(between(random, 4, 70))}) rotate(${r(between(random, 0, 180))})`} />
      ))}
    </>
  ),
};

/** The whole file. The colours are left as variables, for each cover to fill in. */
export const CoverArt = () => (
  <svg xmlns="http://www.w3.org/2000/svg">
    <defs>
      {(Object.keys(groups) as Group[]).map((group, i) => (
        <g key={group} id={group}>{art[group](seeded(i * 101 + 7))}</g>
      ))}
    </defs>
  </svg>
);
