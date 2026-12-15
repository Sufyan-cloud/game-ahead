import type { Group } from "@/lib/genres";
import { hash } from "@/lib/random";
import { STRIP } from "./cover-art";

/** A game's artwork: a window onto its genre's strip, at a spot picked from its name. */
export function Cover({ name, group, shape = "wide", className = "" }: { name: string; group: Group; shape?: "wide" | "square" | "banner"; className?: string }) {
  const seed = hash(name);
  const width = { wide: 190, square: 108, banner: 420 }[shape];
  const x = ((seed % 997) / 997) * (STRIP.width - width);
  const flip = seed & 1 ? `translate(${STRIP.width} 0) scale(-1 1)` : undefined;
  return (
    <svg aria-hidden="true" viewBox={`${x.toFixed(1)} 4 ${width} 112`} preserveAspectRatio="xMidYMid slice" className={className} style={{ background: "var(--tint-back)" }}>
      <use href={`${process.env.BASE_PATH}/art.svg#${group}`} transform={flip} />
    </svg>
  );
}
