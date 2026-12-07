"use client";
import type { ReactNode } from "react";
import { CakeSlice } from "@/components/birthday/CakeArt";
import { useTrueColour } from "@/components/common/TrueColour";
import type { ToyId } from "@/lib/toys";

/**
 * The toys, drawn small and simple. Each is painted in true colours where a
 * phone browser would recolour drawings (see TrueColour). They are still
 * drawings: anything that moves is moved by the play room, not in here.
 */

function Art({ w, h, viewBox, children, pad = 0.15, className }: { w: number; h: number; viewBox: string; children: ReactNode; pad?: number; className?: string }) {
  const { svgRef, canvas } = useTrueColour(w, h, pad);
  return (
    <span className={`relative block ${className ?? ""}`} style={{ width: w, height: h }}>
      <svg ref={svgRef} viewBox={viewBox} width={w} height={h} className="block overflow-visible" aria-hidden>{children}</svg>
      {canvas}
    </span>
  );
}

/** A fish-shaped treat. */
export function TreatArt({ size = 22 }: { size?: number }) {
  return (
    <Art w={size} h={size * 0.6} viewBox="0 0 24 14">
      <path d="M16.5 7 L23 2.2 L22.2 7 L23 11.8 Z" fill="#b8733a" stroke="#7a461c" strokeWidth={0.9} strokeLinejoin="round" />
      <ellipse cx={10} cy={7} rx={8.4} ry={5.2} fill="#c98444" stroke="#7a461c" strokeWidth={0.9} />
      <path d="M5 4.6 C 8 3.2, 12 3.2, 15 4.8" fill="none" stroke="#e3a96a" strokeWidth={1} strokeLinecap="round" />
      <path d="M12.5 4.5 C 11.6 6.2, 11.6 7.8, 12.5 9.5" fill="none" stroke="#9a5a26" strokeWidth={0.8} strokeLinecap="round" />
      <circle cx={5.6} cy={6.4} r={1} fill="#4a2a10" />
    </Art>
  );
}

/** A feather on the end of a string (the string itself is drawn by the room). */
export function FeatherArt({ size = 30 }: { size?: number }) {
  return (
    <Art w={size} h={size * 1.5} viewBox="0 0 30 45">
      <path d="M15 4 C 3 13, 4 30, 15 41 C 26 30, 27 13, 15 4 Z" fill="#26a69a" stroke="#17766d" strokeWidth={0.9} />
      <path d="M15 13 C 8.5 19, 9.5 30, 15 36 C 20.5 30, 21.5 19, 15 13 Z" fill="#f2729c" />
      <path d="M15 22 C 12 25, 12.5 30, 15 33 C 17.5 30, 18 25, 15 22 Z" fill="#ffd166" />
      <path d="M15 2 L15 44" stroke="#0f4f49" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M15 12 L8 9 M15 18 L7 16 M15 12 L22 9 M15 18 L23 16" stroke="#17766d" strokeWidth={0.7} strokeLinecap="round" />
    </Art>
  );
}

/** A ball of yarn with a loose end. */
export function YarnArt({ size = 30 }: { size?: number }) {
  return (
    <Art w={size} h={size} viewBox="0 0 32 32">
      <circle cx={16} cy={16} r={13} fill="#e0566c" stroke="#a8344a" strokeWidth={1.1} />
      <path d="M5.5 12 C 11 7.5, 21 7.5, 27 12.5" fill="none" stroke="#f3909f" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M4 18 C 11 13.5, 21 14.5, 28.5 19.5" fill="none" stroke="#f3909f" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M8 25.5 C 13 20.5, 20 20.5, 25 26" fill="none" stroke="#c23e56" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M12 3.6 C 8.5 11, 9.5 21, 14 28.8" fill="none" stroke="#c23e56" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M26.5 23 C 31 26.5, 30.5 30.5, 25.5 31.5" fill="none" stroke="#e0566c" strokeWidth={1.6} strokeLinecap="round" />
    </Art>
  );
}

/** The red dot, with a soft glow. */
export function LaserDotArt({ size = 22 }: { size?: number }) {
  return (
    <Art w={size} h={size} viewBox="0 0 24 24" pad={0}>
      <circle cx={12} cy={12} r={11.5} fill="#ff2020" opacity={0.12} />
      <circle cx={12} cy={12} r={7.5} fill="#ff2a2a" opacity={0.25} />
      <circle cx={12} cy={12} r={4.2} fill="#ff3020" />
      <circle cx={12} cy={12} r={1.8} fill="#ffe0dc" />
    </Art>
  );
}

/** The laser pointer itself (for the toy shelf). */
export function LaserPenArt({ size = 40 }: { size?: number }) {
  return (
    <Art w={size} h={size * 0.6} viewBox="0 0 40 24">
      <path d="M24 12 L37 12" stroke="#ff3020" strokeWidth={1.5} opacity={0.75} strokeLinecap="round" />
      <circle cx={37.5} cy={12} r={2.6} fill="#ff2a2a" />
      <rect x={2} y={8.5} width={23} height={7} rx={3.5} fill="#3a3f4b" stroke="#22252d" strokeWidth={0.8} />
      <rect x={21} y={9.5} width={3.5} height={5} rx={1} fill="#9aa1ad" />
      <circle cx={11} cy={8.5} r={1.7} fill="#ff3b30" stroke="#22252d" strokeWidth={0.5} />
    </Art>
  );
}

/** A felt mouse stuffed with catnip. */
export function MouseArt({ size = 34 }: { size?: number }) {
  return (
    <Art w={size} h={size * 0.62} viewBox="0 0 36 22">
      <path d="M5 15.5 C -1.5 15, -2.5 8, 2 5.5" fill="none" stroke="#6d6976" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M4 15 C 4 8, 14 4, 22 8 C 27 10, 30 13, 32 16.2 C 25 19.5, 10 20.5, 4 15 Z" fill="#9b97a6" stroke="#6d6976" strokeWidth={1} />
      <ellipse cx={22} cy={8.2} rx={3.6} ry={3.1} fill="#f0a6b8" stroke="#6d6976" strokeWidth={0.9} />
      <circle cx={27.2} cy={13} r={1} fill="#26232c" />
      <circle cx={32} cy={16.2} r={1.2} fill="#e9798f" />
      <path d="M11 14 C 13 10.5, 17.5 10.5, 19 12.5 C 17 15, 13.5 16, 11 14 Z" fill="#6cab4c" stroke="#3f7a2b" strokeWidth={0.6} />
      <path d="M11.5 13.8 L 18.5 12.6" stroke="#3f7a2b" strokeWidth={0.5} />
    </Art>
  );
}

const CARD = { side: "#c8975b", edge: "#8d6436", inside: "#7d5631", flap: "#d8ab70", tape: "#ead09a" };

/** The back of the box: the inside wall, seen over the front edge. */
export function BoxBackArt({ w }: { w: number }) {
  return (
    <Art w={w} h={w * 0.5} viewBox="0 0 100 50" pad={0.2}>
      <path d="M3 8 L-6 -4 L24 -6 L26 8 Z" fill={CARD.flap} stroke={CARD.edge} strokeWidth={1} strokeLinejoin="round" />
      <path d="M97 8 L106 -5 L76 -6 L74 8 Z" fill={CARD.flap} stroke={CARD.edge} strokeWidth={1} strokeLinejoin="round" />
      <rect x={3} y={6} width={94} height={44} fill={CARD.inside} stroke={CARD.edge} strokeWidth={1} />
      <path d="M3 9 L97 9" stroke="#6a4727" strokeWidth={2} />
    </Art>
  );
}

/** The front of the box, which hides whoever is sitting in it. */
export function BoxFrontArt({ w }: { w: number }) {
  return (
    <Art w={w} h={w * 0.46} viewBox="0 0 100 46" pad={0.2}>
      <path d="M0 6 L-9 -5 L30 -3 L33 6 Z" fill={CARD.flap} stroke={CARD.edge} strokeWidth={1} strokeLinejoin="round" />
      <path d="M100 6 L109 -6 L70 -3 L67 6 Z" fill={CARD.flap} stroke={CARD.edge} strokeWidth={1} strokeLinejoin="round" />
      <rect x={0} y={5} width={100} height={41} fill={CARD.side} stroke={CARD.edge} strokeWidth={1.1} />
      <rect x={44} y={5} width={12} height={17} fill={CARD.tape} opacity={0.9} />
      <path d="M14 30 L14 22 M11 25 L14 22 L17 25 M22 30 L22 22 M19 25 L22 22 L25 25" fill="none" stroke={CARD.edge} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 34 L88 34" stroke={CARD.edge} strokeWidth={1} opacity={0.6} strokeLinecap="round" />
    </Art>
  );
}

/** A small picture of each toy for the shelf. */
export function ToyIcon({ id, size = 40 }: { id: ToyId; size?: number }) {
  switch (id) {
    case "treats": return <TreatArt size={size * 0.8} />;
    case "feather": return <FeatherArt size={size * 0.6} />;
    case "yarn": return <YarnArt size={size * 0.75} />;
    case "laser": return <LaserPenArt size={size} />;
    case "box": return <BoxFrontArt w={size * 0.9} />;
    case "mouse": return <MouseArt size={size * 0.85} />;
    case "cake": return <CakeSlice size={size * 0.9} />;
  }
}
