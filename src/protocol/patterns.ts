// Built-in patterns (the controller runs them itself; the app just picks one and a speed).
// One shared list so every controller on a zone runs the same pattern, whichever family it is.
// Interior only: the exterior stays solid colors (havok, 2026-12-03).
import type { Bytes } from './types';

export type PatternId = 'breathe' | 'fade' | 'jump' | 'flash' | 'flashAll';

export const PATTERNS: { id: PatternId; label: string; usesColor: boolean }[] = [
  { id: 'breathe', label: 'Breathe', usesColor: true },
  { id: 'fade', label: 'Color fade', usesColor: false },
  { id: 'jump', label: 'Color jump', usesColor: false },
  { id: 'flash', label: 'Flash', usesColor: true },
  { id: 'flashAll', label: 'Rainbow flash', usesColor: false },
];

export const patternLabel = (id: PatternId) => PATTERNS.find((p) => p.id === id)?.label ?? id;
export const patternUsesColor = (id: PatternId) => !!PATTERNS.find((p) => p.id === id)?.usesColor;

/**
 * Single-color patterns only come in seven colors on these boxes. Both families list them in this
 * order: red, green, blue, yellow, cyan, magenta, white.
 */
export const BASIC = ['red', 'green', 'blue', 'yellow', 'cyan', 'magenta', 'white'] as const;
export type Basic = (typeof BASIC)[number];

/** The basic color closest to an RGB pick (pale colors read as white). */
export function nearestBasic([r, g, b]: [number, number, number]): Basic {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (max === 0 || d / max < 0.25) return 'white';
  let h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (h >= 330 || h < 30) return 'red';
  if (h < 90) return 'yellow';
  if (h < 150) return 'green';
  if (h < 210) return 'cyan';
  if (h < 270) return 'blue';
  return 'magenta';
}

const idx = (c: Basic) => BASIC.indexOf(c);
const clampSpeed = (s: number) => Math.max(0, Math.min(100, Math.round(s)));

/**
 * ELK-BLEDOM family (Opt7 boxes). Source: dave-code-ruiz/elkbledom effect table.
 * Effect 7e 00 03 MM 03 00 00 00 ef, speed 7e 00 02 SS 00 00 00 00 ef (0–100, higher = faster).
 * Unverified on havok's interior boxes.
 */
export function elkPattern(p: PatternId, speed: number, rgb: [number, number, number]): Bytes[] {
  const c = idx(nearestBasic(rgb));
  const mode = { breathe: 0x8b + c, fade: 0x8a, jump: 0x88, flash: 0x96 + c, flashAll: 0x95 }[p];
  return [
    [0x7e, 0x00, 0x03, mode, 0x03, 0x00, 0x00, 0x00, 0xef],
    [0x7e, 0x00, 0x02, clampSpeed(speed), 0x00, 0x00, 0x00, 0x00, 0xef],
  ];
}

/**
 * HappyLighting / Triones family. Built-in mode bb MM SS 44, MM 0x25–0x38, SS 0x01 (fastest) up.
 * The slow end is capped at 0x80; the full 0xff crawls. Unverified on havok's interior boxes.
 */
export function trionesPattern(p: PatternId, speed: number, rgb: [number, number, number]): Bytes[] {
  const c = idx(nearestBasic(rgb));
  const mode = { breathe: 0x26 + c, fade: 0x25, jump: 0x38, flash: 0x31 + c, flashAll: 0x30 }[p];
  const ss = Math.max(1, Math.round(1 + ((100 - clampSpeed(speed)) / 100) * 0x7f));
  return [[0xbb, mode, ss, 0x44]];
}
