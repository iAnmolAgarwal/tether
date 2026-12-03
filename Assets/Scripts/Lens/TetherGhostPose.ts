/**
 * TetherGhostPose: where the joints of the full-size worker are. Plain
 * TypeScript, no scene and no Lens types, so it is unit tested in Node.
 *
 * Owns: three believable postures built from the dorsal D-ring downwards.
 * "stand": upright on a level, arms by the sides (the wearer seen from outside).
 * "hang": suspended in a harness, leaning forward, arms loose, legs dangling
 * behind the line of the rope. "strike": meeting the level below, pitched
 * forward, arms thrown out, knees buckling; the less room there is between the
 * D-ring and that level the deeper it crumples, down to lying on it.
 * The one length given from outside is `drop`, from the D-ring to the lowest
 * point of the figure; the posture fits itself into it, so the figure is never
 * moved to a height the core did not give.
 * Frame: origin at the D-ring; x to the figure's right, y up, f out of its
 * chest. Centimetres.
 */

export interface Joint {
  x: number;
  y: number;
  f: number;
}

export type PoseKind = "hang" | "strike" | "stand";

/** The D-ring above the soles, standing or hanging, cm. */
export const HANG_DROP_CM = 152;
/** The least room a figure crumples into: lying on the level below, cm. */
export const MIN_DROP_CM = 40;
/** Crumpled on landing from a free fall: the D-ring above the soles, cm. */
export const LANDING_DROP_CM = 112;
/** The deepest a figure still stands when it has only just met the level, cm. */
export const STRIKE_DROP_CM = 130;

export const THIGH_CM = 44;
export const SHIN_CM = 42;
const UPPER_ARM_CM = 30;
const FOREARM_CM = 27;
const HAND_CM = 9;
/** The middle of the spine stands this far in front of the D-ring. */
export const SPINE_F_CM = 10.5;
/** Along the spine from the D-ring's level, cm. */
export const HIP_T = -60;
const SHOULDER_T = -8;
const NECK_T = 3;
const HIP_HALF = 9.5;
const SHOULDER_HALF = 19.5;
/** Radius of the boot, which is the lowest part, cm. */
export const BOOT_R = 4.6;

export interface GhostPose {
  kind: PoseKind;
  /** The torso's lean forward from upright, radians. */
  lean: number;
  drop: number;
  /** Middle of the head, and the unit direction through its crown (y, f). */
  head: Joint;
  crown: Joint;
  neck: Joint;
  /** Left and right of each. */
  shoulders: [Joint, Joint];
  elbows: [Joint, Joint];
  wrists: [Joint, Joint];
  hands: [Joint, Joint];
  hips: [Joint, Joint];
  knees: [Joint, Joint];
  ankles: [Joint, Joint];
  toes: [Joint, Joint];
}

/**
 * A point on the leaning torso: `t` cm up the spine from the D-ring's level
 * (negative towards the hips), `d` cm in front of the D-ring across it.
 */
export function onSpine(lean: number, t: number, d: number, x: number = 0): Joint {
  return {
    x,
    y: Math.cos(lean) * t - Math.sin(lean) * d,
    f: Math.sin(lean) * t + Math.cos(lean) * d,
  };
}

const plus = (a: Joint, x: number, y: number, f: number): Joint => ({
  x: a.x + x,
  y: a.y + y,
  f: a.f + f,
});

/** `length` cm from `from` along a direction. */
function along(from: Joint, x: number, y: number, f: number, length: number): Joint {
  const k = length / Math.max(1e-6, Math.hypot(x, y, f));
  return plus(from, x * k, y * k, f * k);
}

/**
 * The knee between a hip and an ankle, bending towards `pole`. An ankle out of
 * reach is drawn back along the line to where the straight leg ends.
 */
function knee(hip: Joint, wanted: Joint, pole: Joint): { knee: Joint; ankle: Joint } {
  const dx = wanted.x - hip.x;
  const dy = wanted.y - hip.y;
  const df = wanted.f - hip.f;
  const far = Math.max(1e-6, Math.hypot(dx, dy, df));
  const reach = Math.max(Math.abs(THIGH_CM - SHIN_CM) + 2, Math.min(THIGH_CM + SHIN_CM - 0.5, far));
  const ux = dx / far;
  const uy = dy / far;
  const uf = df / far;
  const ankle = plus(hip, ux * reach, uy * reach, uf * reach);
  const a = (THIGH_CM * THIGH_CM - SHIN_CM * SHIN_CM + reach * reach) / (2 * reach);
  const h = Math.sqrt(Math.max(0, THIGH_CM * THIGH_CM - a * a));
  // The pole with its part along the leg taken out.
  const dot = pole.x * ux + pole.y * uy + pole.f * uf;
  const px = pole.x - dot * ux;
  const py = pole.y - dot * uy;
  const pf = pole.f - dot * uf;
  const len = Math.max(1e-6, Math.hypot(px, py, pf));
  return {
    knee: plus(hip, ux * a + (px / len) * h, uy * a + (py / len) * h, uf * a + (pf / len) * h),
    ankle,
  };
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The posture whose lowest point lies `drop` cm below the D-ring. */
export function ghostPose(kind: PoseKind, drop: number): GhostPose {
  const room = Math.max(MIN_DROP_CM, Math.min(HANG_DROP_CM, drop));
  const strike = kind === "strike";
  const stand = kind === "stand";
  // 0 while it still has room to crouch, 1 lying on the level.
  const flat = Math.max(0, Math.min(1, (100 - room) / (100 - MIN_DROP_CM)));
  const lean = ((strike ? mix(44, 82, flat) : stand ? 4 : 30) * Math.PI) / 180;
  const headLean = lean * (strike ? 0.75 : 0.55);
  const floor = -room;
  const clear = (j: Joint, radius: number): Joint => ({
    x: j.x,
    y: Math.max(floor + radius, j.y),
    f: j.f,
  });
  const neck = onSpine(lean, NECK_T, SPINE_F_CM);
  const crown: Joint = { x: 0, y: Math.cos(headLean), f: Math.sin(headLean) };
  const head = clear(plus(neck, 0, crown.y * 13, crown.f * 13 + 1), 11);
  const side = <T>(f: (s: -1 | 1) => T): [T, T] => [f(-1), f(1)];
  const shoulders = side((s) => clear(onSpine(lean, SHOULDER_T, SPINE_F_CM, s * SHOULDER_HALF), 5));
  const elbows = side((s) => {
    const from = shoulders[s < 0 ? 0 : 1];
    const j = strike
      ? along(from, s * 0.82, -0.55, 0.15, UPPER_ARM_CM)
      : stand
        ? along(from, s * 0.16, -0.98, 0, UPPER_ARM_CM)
        : along(from, s * 0.55, -0.82, 0.12, UPPER_ARM_CM);
    return clear(j, 4.5);
  });
  const wrists = side((s) => {
    const from = elbows[s < 0 ? 0 : 1];
    const j = strike
      ? along(from, s * 0.4, -0.72, 0.56, FOREARM_CM)
      : stand
        ? along(from, s * 0.05, -0.99, 0.12, FOREARM_CM)
        : along(from, s * 0.16, -0.7, 0.7, FOREARM_CM);
    return clear(j, 3.6);
  });
  const hands = side((s) => {
    const i = s < 0 ? 0 : 1;
    const e = elbows[i];
    const w = wrists[i];
    return clear(along(w, w.x - e.x, w.y - e.y, w.f - e.f, HAND_CM), 3.2);
  });
  const hips = side((s) => clear(onSpine(lean, HIP_T, SPINE_F_CM, s * HIP_HALF), 10));
  // The boot hangs toe down in the air and lies nearly flat on the level.
  const toeDrop = strike || stand ? 2 : 9;
  const toeReach = strike || stand ? 17 : 12;
  const ankleY = floor + BOOT_R + toeDrop;
  const legs = side((s) => {
    const hip = hips[s < 0 ? 0 : 1];
    // Landing, the feet splay and the knees break forward and out.
    const foot: Joint = {
      x: s * (strike ? 27 : stand ? 12 : 19),
      y: ankleY,
      f: hip.f + (strike ? mix(-12, -66, flat) : stand ? 0 : -13),
    };
    const pole: Joint = strike
      ? { x: s * 0.85, y: flat, f: 1 - 0.8 * flat }
      : { x: s * 0.35, y: 0, f: 1 };
    const leg = knee(hip, foot, pole);
    return { knee: clear(leg.knee, 5.8), ankle: leg.ankle };
  });
  const knees: [Joint, Joint] = [legs[0].knee, legs[1].knee];
  const ankles: [Joint, Joint] = [legs[0].ankle, legs[1].ankle];
  const toes = side((s) => {
    const a = ankles[s < 0 ? 0 : 1];
    return clear(plus(a, s * 2, -toeDrop, toeReach), BOOT_R);
  });
  return {
    kind,
    lean,
    drop: room,
    head,
    crown,
    neck,
    shoulders,
    elbows,
    wrists,
    hands,
    hips,
    knees,
    ankles,
    toes,
  };
}

/** Every joint of a posture, the D-ring's origin included. */
export function jointsOf(p: GhostPose): Joint[] {
  return [{ x: 0, y: 0, f: 0 }, p.head, p.neck].concat(
    p.shoulders,
    p.elbows,
    p.wrists,
    p.hands,
    p.hips,
    p.knees,
    p.ankles,
    p.toes,
  );
}
