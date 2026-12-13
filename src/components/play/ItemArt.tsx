"use client";
import type { ItemId } from "@/lib/toys";
import { Art } from "./ToyArt";

/**
 * Floor items for the play room, drawn small and simple like the other toys.
 * `level` is how much is left (food and drink), `tipped` is knocked over, and
 * each change of `bump` replays the item's own move (a wobble, snow swirling,
 * the laptop screen filling up).
 */

/** Width and height on the floor, in pixels. */
export const ITEM_SIZE: Record<ItemId, [number, number]> = {
  cucumber: [56, 20], duck: [38, 36], snowball: [30, 28], gingerbread: [34, 40], bauble: [30, 32], snowglobe: [40, 46],
  laptop: [72, 40], glass: [24, 38], mirror: [52, 92], fish: [48, 22], blanket: [150, 16], banana: [52, 22], milk: [46, 16], vacuum: [58, 22],
};

type P = { level: number; tipped: boolean; still: boolean };

function Cucumber() {
  return (
    <>
      <path d="M 4 12 C 4 4 16 3 30 4 C 44 5 54 7 54 12 C 54 17 44 19 30 19 C 16 19 4 19 4 12 Z" fill="#3f8f3a" stroke="#235a20" strokeWidth={1} />
      <path d="M 10 9 C 20 7 36 7 48 9" fill="none" stroke="#7cc46a" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      {[14, 24, 34, 44].map((x) => <circle key={x} cx={x} cy={14} r={0.9} fill="#235a20" />)}
      <ellipse cx={54} cy={12} rx={1.8} ry={3} fill="#c9e7a8" stroke="#235a20" strokeWidth={0.6} />
    </>
  );
}
function Duck() {
  return (
    <>
      <path d="M 4 24 C 4 15 12 14 20 17 C 24 18 30 16 33 20 C 36 26 32 34 20 34 C 9 34 4 30 4 24 Z" fill="#ffd23f" stroke="#c99a00" strokeWidth={1} />
      <circle cx={22} cy={11} r={8} fill="#ffd23f" stroke="#c99a00" strokeWidth={1} />
      <path d="M 29 11 C 34 10 37 12 35 14 C 33 15 30 15 28 14 Z" fill="#ff8a1f" stroke="#c35f00" strokeWidth={0.8} />
      <circle cx={24.5} cy={9} r={1.4} fill="#1b1b1b" /><circle cx={25} cy={8.5} r={0.4} fill="#fff" />
      <path d="M 9 23 C 13 26 19 26 22 22" fill="none" stroke="#e0b100" strokeWidth={1.2} strokeLinecap="round" />
    </>
  );
}
function Snowball({ level }: P) {
  const k = Math.max(0.35, Math.sqrt(level));
  return (
    <g transform={`translate(15 27) scale(${k}) translate(-15 -27)`}>
      <circle cx={15} cy={15} r={12.5} fill="#f8fbff" stroke="#aac4dc" strokeWidth={1} />
      <path d="M 7 12 C 9 8 13 6 17 6" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <circle cx={19} cy={19} r={2} fill="#dce9f5" /><circle cx={10} cy={20} r={1.4} fill="#dce9f5" />
    </g>
  );
}
function Gingerbread({ level, tipped }: P) {
  return (
    <g transform={tipped ? "rotate(-90 17 36) translate(-14 18)" : undefined}>
      <clipPath id="gb-clip"><rect x={0} y={40 - 40 * level} width={34} height={40} /></clipPath>
      <g clipPath="url(#gb-clip)">
        <path d="M 17 1 C 22 1 25 4 25 8 C 25 11 24 12 23 13 L 31 15 C 34 16 34 20 31 21 L 25 21 L 28 33 C 29 37 25 39 23 36 L 17 28 L 11 36 C 9 39 5 37 6 33 L 9 21 L 3 21 C 0 20 0 16 3 15 L 11 13 C 10 12 9 11 9 8 C 9 4 12 1 17 1 Z" fill="#c07a3e" stroke="#7d4718" strokeWidth={1} />
        <path d="M 4 18 L 9 18 M 25 18 L 30 18 M 8 33 L 11 30 M 26 33 L 23 30" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" />
        <circle cx={14.5} cy={7} r={1.1} fill="#3a1d08" /><circle cx={19.5} cy={7} r={1.1} fill="#3a1d08" />
        <path d="M 14 10 C 16 11.5 18 11.5 20 10" fill="none" stroke="#3a1d08" strokeWidth={0.9} strokeLinecap="round" />
        {[16, 20, 24].map((y, i) => <circle key={y} cx={17} cy={y} r={1.4} fill={["#e8343f", "#2f9e5b", "#e8343f"][i]} />)}
      </g>
    </g>
  );
}
function Bauble() {
  return (
    <>
      <rect x={12} y={1} width={6} height={4} rx={1} fill="#e5b93c" stroke="#a37e14" strokeWidth={0.8} />
      <circle cx={15} cy={18} r={13} fill="#d8343f" stroke="#8e1a25" strokeWidth={1} />
      <path d="M 3 16 C 10 20 20 20 27 16" fill="none" stroke="#f2c14e" strokeWidth={2} />
      <path d="M 8 11 C 10 8 13 7 15 7" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.75} />
    </>
  );
}
function SnowGlobe({ still }: P) {
  return (
    <>
      <path d="M 6 38 L 34 38 L 37 45 L 3 45 Z" fill="#8a5a2b" stroke="#5a3814" strokeWidth={1} />
      <circle cx={20} cy={21} r={17} fill="#d9ecfb" stroke="#8fb3d1" strokeWidth={1} opacity={0.95} />
      <path d="M 9 32 C 14 28 26 28 31 32 Z" fill="#fff" />
      <path d="M 16 29 L 16 23 L 20 19 L 24 23 L 24 29 Z" fill="#d8343f" stroke="#8e1a25" strokeWidth={0.7} />
      <path d="M 26 29 L 28 21 L 30 29 Z" fill="#2f9e5b" />
      <g className={still ? undefined : "globe-snow"} fill="#fff">
        {[[12, 12], [20, 9], [27, 13], [15, 18], [25, 20], [11, 24], [29, 25], [19, 15]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1} />)}
      </g>
      <path d="M 9 14 C 11 9 15 6 19 5" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
    </>
  );
}
function Laptop({ still }: P) {
  return (
    <>
      <path d="M 12 2 L 60 2 C 62 2 63 3 63 5 L 63 31 L 9 31 L 9 5 C 9 3 10 2 12 2 Z" fill="#3a4250" stroke="#20262f" strokeWidth={1} />
      <rect x={12} y={5} width={48} height={23} rx={1} fill="#16222d" />
      <g className={still ? undefined : "laptop-code"} strokeLinecap="round" strokeWidth={1.6}>
        <path d="M 15 9 H 30" stroke="#7cc6fe" /><path d="M 18 13 H 40" stroke="#c3e88d" /><path d="M 18 17 H 34" stroke="#f78c6c" /><path d="M 15 21 H 26" stroke="#7cc6fe" /><path d="M 18 25 H 44" stroke="#c3e88d" />
      </g>
      <path d="M 2 31 L 70 31 L 67 38 C 66.5 39 66 39.5 65 39.5 L 7 39.5 C 6 39.5 5.5 39 5 38 Z" fill="#9aa3b2" stroke="#5f6877" strokeWidth={1} />
      <path d="M 28 34.5 H 44" stroke="#6f7887" strokeWidth={1.4} strokeLinecap="round" />
    </>
  );
}
function Glass({ level, tipped }: P) {
  if (tipped) {
    return (
      <>
        <ellipse cx={4} cy={35} rx={20} ry={2.4} fill="#9fd3ff" opacity={0.7} />
        <path d="M -6 28 L 20 30 L 20 37 L -6 39 Z" fill="#e8f4fd" stroke="#8fb3d1" strokeWidth={1} opacity={0.9} />
      </>
    );
  }
  const top = 6 + (1 - level) * 28;
  return (
    <>
      <path d="M 2 2 L 22 2 L 19.5 36 C 19.4 37 18.6 37.5 17.6 37.5 L 6.4 37.5 C 5.4 37.5 4.6 37 4.5 36 Z" fill="#eef7fe" stroke="#8fb3d1" strokeWidth={1} opacity={0.9} />
      {level > 0.04 && <path d={`M ${2.3 + (top / 38) * 2.2} ${top} L ${21.7 - (top / 38) * 2.2} ${top} L 19.4 36 C 19.3 36.8 18.6 37.2 17.6 37.2 L 6.4 37.2 C 5.4 37.2 4.7 36.8 4.6 36 Z`} fill="#9fd3ff" opacity={0.75} />}
      <path d="M 6 6 L 7 30" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
    </>
  );
}
function Mirror() {
  return (
    <>
      <path d="M 10 90 L 18 70 M 42 90 L 34 70" stroke="#8a5a2b" strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={26} cy={38} rx={22} ry={34} fill="#8a5a2b" stroke="#5a3814" strokeWidth={1} />
      <ellipse cx={26} cy={38} rx={18} ry={30} fill="#cfe4f2" />
      <path d="M 14 22 C 16 14 21 10 26 9" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.85} />
      <path d="M 33 50 L 38 42 M 30 58 L 37 49" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
    </>
  );
}
function Fish({ level }: P) {
  return (
    <>
      <clipPath id="fish-clip"><rect x={0} y={0} width={4 + 44 * level} height={22} /></clipPath>
      <g clipPath="url(#fish-clip)">
        <path d="M 2 11 L 10 3 L 10 19 Z" fill="#8fa7b8" stroke="#4e6475" strokeWidth={0.9} strokeLinejoin="round" />
        <path d="M 9 11 C 14 3 30 2 40 6 C 45 8 47 10 47 11 C 47 12 45 14 40 16 C 30 20 14 19 9 11 Z" fill="#a9c0cf" stroke="#4e6475" strokeWidth={0.9} />
        <path d="M 14 11 C 22 8 32 8 42 11" fill="none" stroke="#e4eef5" strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={41} cy={9.5} r={1.4} fill="#1b1b1b" />
        <path d="M 37 6 C 36 9 36 13 37 16" fill="none" stroke="#4e6475" strokeWidth={0.8} />
      </g>
    </>
  );
}
function Blanket() {
  return (
    <>
      <path d="M 3 6 C 3 3 6 2 10 2 L 140 2 C 144 2 147 3 147 6 L 147 12 C 147 14 145 15 142 15 L 8 15 C 5 15 3 14 3 12 Z" fill="#c9455a" stroke="#86202f" strokeWidth={1} />
      <path d="M 10 5 H 140 M 10 12 H 140" stroke="#f2c14e" strokeWidth={1.2} strokeDasharray="5 4" />
      <rect x={128} y={6} width={10} height={4} rx={1} fill="#20262f" /><circle cx={135.5} cy={8} r={1} fill="#ff6a3d" />
    </>
  );
}
function Banana() {
  return (
    <>
      <path d="M 4 8 C 12 20 36 22 48 10 C 49 9 48 7 46 8 C 34 15 16 14 7 5 C 6 4 3 5 4 8 Z" fill="#ffd84a" stroke="#b58e00" strokeWidth={1} />
      <path d="M 4 7 L 1 5" stroke="#5a3814" strokeWidth={2} strokeLinecap="round" /><path d="M 47 9 L 50 8" stroke="#5a3814" strokeWidth={2} strokeLinecap="round" />
      <path d="M 12 12 C 20 16 32 16 42 11" fill="none" stroke="#e9b800" strokeWidth={1} />
      <path d="M 20 13 L 22 16 M 28 14 L 29 17 M 36 13 L 36 16" stroke="#3f8f3a" strokeWidth={1.2} strokeLinecap="round" />
    </>
  );
}
function Milk({ level }: P) {
  return (
    <>
      <ellipse cx={23} cy={10} rx={22} ry={5.5} fill="#f2f0ea" stroke="#a9a193" strokeWidth={1} />
      <path d="M 1 10 C 3 14 10 15.5 23 15.5 C 36 15.5 43 14 45 10" fill="#e4e0d6" stroke="#a9a193" strokeWidth={1} />
      {level > 0.04 && <ellipse cx={23} cy={9.6} rx={16 * Math.sqrt(level)} ry={3.6 * Math.sqrt(level)} fill="#ffffff" stroke="#e8e4da" strokeWidth={0.6} />}
    </>
  );
}
function Vacuum() {
  return (
    <>
      <path d="M 2 14 C 2 6 12 3 29 3 C 46 3 56 6 56 14 L 56 16 C 56 19 46 21 29 21 C 12 21 2 19 2 16 Z" fill="#2f3540" stroke="#151a21" strokeWidth={1} />
      <path d="M 6 12 C 12 7 46 7 52 12" fill="none" stroke="#596171" strokeWidth={1.6} />
      <circle cx={29} cy={9} r={2.4} fill="#7cf0a6" className="vacuum-light" />
      <path d="M 4 17 C 14 20 44 20 54 17" fill="none" stroke="#151a21" strokeWidth={1.4} />
    </>
  );
}

export function ItemArt({ id, fit, scale = 1, level = 1, tipped = false, still = false }: { id: ItemId; fit?: number; scale?: number; level?: number; tipped?: boolean; still?: boolean }) {
  const [w0, h0] = ITEM_SIZE[id];
  const k = fit ? Math.min(fit / w0, fit / h0) * (id === "blanket" ? 1.15 : 1) : scale;
  const w = w0 * k, h = h0 * k;
  const p: P = { level, tipped, still };
  const body = (() => {
    switch (id) {
      case "cucumber": return <Cucumber />;
      case "duck": return <Duck />;
      case "snowball": return <Snowball {...p} />;
      case "gingerbread": return <Gingerbread {...p} />;
      case "bauble": return <Bauble />;
      case "snowglobe": return <SnowGlobe {...p} />;
      case "laptop": return <Laptop {...p} />;
      case "glass": return <Glass {...p} />;
      case "mirror": return <Mirror />;
      case "fish": return <Fish {...p} />;
      case "blanket": return <Blanket />;
      case "banana": return <Banana />;
      case "milk": return <Milk {...p} />;
      case "vacuum": return <Vacuum />;
    }
  })();
  return <Art w={w} h={h} viewBox={`0 0 ${w0} ${h0}`} pad={0.35}>{body}</Art>;
}
