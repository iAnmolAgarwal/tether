/**
 * TetherScreenLayout: what the wearer sees, worked out on the flat window.
 * Plain TypeScript, no scene and no Lens types, so it is unit tested in Node.
 *
 * Owns: the "is the ghost being watched" test (angle off the gaze and gaze
 * pitch, both with hysteresis), the "looking steeply down" test, boxes and
 * lines on the window, spreading rows inside limits, placing labels so that
 * they stay inside the window and off each other and off the things to keep
 * clear, choosing the spot of the edge warning, and saying which way an
 * out-of-view point lies.
 * Window coordinates are tangents of the angle off the gaze: u to the right,
 * v up.
 * Must not: compute any fall-arrest quantity.
 */

export interface WatchLimits {
  /** Starts watching within this angle of the gaze, and stops beyond `exitAngleDeg`. */
  enterAngleDeg: number;
  exitAngleDeg: number;
  /** Starts watching only looking down at least this far, and stops above `exitPitchDeg`. */
  enterPitchDeg: number;
  exitPitchDeg: number;
}

/**
 * The console rests about 12 degrees below eye level, so looking at it (under
 * `exitPitchDeg`) always brings it back: watching can never trap the wearer.
 */
export const WATCH: WatchLimits = {
  enterAngleDeg: 20,
  exitAngleDeg: 27,
  enterPitchDeg: 40,
  exitPitchDeg: 34,
};

/** Whether the ghost is watched now, given whether it was. */
export function watchStep(
  was: boolean,
  angleDeg: number,
  pitchDownDeg: number,
  limits: WatchLimits = WATCH,
): boolean {
  const angle = was ? limits.exitAngleDeg : limits.enterAngleDeg;
  const pitch = was ? limits.exitPitchDeg : limits.enterPitchDeg;
  return angleDeg <= angle && pitchDownDeg >= pitch;
}

/** Looking down this steeply (and back above the second figure) the console stands down. */
export const STEEP = { enterPitchDeg: 50, exitPitchDeg: 44 };

/** Whether the gaze is steeply down now, given whether it was. */
export function steepStep(was: boolean, pitchDownDeg: number): boolean {
  return pitchDownDeg >= (was ? STEEP.exitPitchDeg : STEEP.enterPitchDeg);
}

interface Xyz {
  x: number;
  y: number;
  z: number;
}

/** The angle between two directions, degrees (180 for a zero direction). */
export function angleBetweenDeg(a: Xyz, b: Xyz): number {
  const len = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z);
  if (len < 1e-9) {
    return 180;
  }
  const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / len;
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** How far below level a direction points, degrees (+Y is up; negative looking up). */
export function pitchDownDeg(look: Xyz): number {
  return (Math.atan2(-look.y, Math.hypot(look.x, look.z)) * 180) / Math.PI;
}

export interface Box {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** Half the SPECS window, degrees across and up, and the margin words keep inside it. */
const WINDOW_HALF_W_DEG = 15.7;
const WINDOW_HALF_H_DEG = 18.5;
const WINDOW_MARGIN_DEG = 0.7;

const tan = (deg: number): number => Math.tan((deg * Math.PI) / 180);

/** The part of the window words may use. */
export const WINDOW: Box = {
  left: -tan(WINDOW_HALF_W_DEG - WINDOW_MARGIN_DEG),
  right: tan(WINDOW_HALF_W_DEG - WINDOW_MARGIN_DEG),
  bottom: -tan(WINDOW_HALF_H_DEG - WINDOW_MARGIN_DEG),
  top: tan(WINDOW_HALF_H_DEG - WINDOW_MARGIN_DEG),
};

/**
 * Where a one-off line of words goes: centred at (u, v) if that is clear, else
 * the nearest spot just under, over or beside the things to keep clear, always
 * inside the window.
 */
export function placeWords(
  u: number,
  v: number,
  width: number,
  height: number,
  keepOff: readonly Box[],
  window: Box = WINDOW,
): { u: number; v: number } {
  const across = (x: number): number =>
    Math.max(window.left + width / 2, Math.min(window.right - width / 2, x));
  const upright = (x: number): number =>
    Math.max(window.bottom + height / 2, Math.min(window.top - height / 2, x));
  const us = [across(u)];
  const vs = [upright(v)];
  for (const k of keepOff) {
    us.push(across(k.left - width / 2 - 0.004), across(k.right + width / 2 + 0.004));
    vs.push(upright(k.bottom - height * 0.7), upright(k.top + height * 0.7));
  }
  let best = { u: us[0], v: vs[0] };
  let bestCost = Infinity;
  for (const x of us) {
    for (const y of vs) {
      const box = {
        left: x - width / 2,
        right: x + width / 2,
        bottom: y - height / 2,
        top: y + height / 2,
      };
      let covered = 0;
      for (const k of keepOff) covered += overlapArea(box, k);
      const cost = covered * 1e6 + Math.abs(y - v) + Math.abs(x - u) * 1.2;
      if (cost < bestCost) {
        bestCost = cost;
        best = { u: x, v: y };
      }
    }
  }
  return best;
}

/** The smallest box round some points. */
export function boxAround(points: readonly { u: number; v: number }[], pad: number = 0): Box {
  const out: Box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
  for (const p of points) {
    out.left = Math.min(out.left, p.u - pad);
    out.right = Math.max(out.right, p.u + pad);
    out.bottom = Math.min(out.bottom, p.v - pad);
    out.top = Math.max(out.top, p.v + pad);
  }
  return out;
}

/** Shared area of two boxes (0 when they only touch or are apart). */
export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom);
  return w > 1e-9 && h > 1e-9 ? w * h : 0;
}

export function inside(b: Box, window: Box): boolean {
  return (
    b.left >= window.left - 1e-9 &&
    b.right <= window.right + 1e-9 &&
    b.bottom >= window.bottom - 1e-9 &&
    b.top <= window.top + 1e-9
  );
}

/** True when the segment from (au, av) to (bu, bv) passes through the box. */
export function segmentHitsBox(au: number, av: number, bu: number, bv: number, box: Box): boolean {
  let t0 = 0;
  let t1 = 1;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-12) {
      return q >= 0;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  const du = bu - au;
  const dv = bv - av;
  return (
    clip(-du, au - box.left) &&
    clip(du, box.right - au) &&
    clip(-dv, av - box.bottom) &&
    clip(dv, box.top - av)
  );
}

/**
 * Moves row centres apart so none is nearer than `gap` to its neighbour, as
 * close as it can to where each wanted to be. Input in any order; the result
 * matches it index for index.
 */
export function spreadLabels(wanted: readonly number[], gap: number): number[] {
  return spreadWithin(wanted, gap, -Infinity, Infinity);
}

/**
 * As spreadLabels, with every centre kept within `low` and `high`. When the
 * rows cannot all fit, the gap shrinks until they do.
 */
export function spreadWithin(
  wanted: readonly number[],
  gap: number,
  low: number,
  high: number,
): number[] {
  const n = wanted.length;
  const g = n > 1 ? Math.max(0, Math.min(gap, (high - low) / (n - 1))) : gap;
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b] || a - b);
  // Pool adjacent clusters: each cluster sits centred on the mean of what its rows want.
  const clusters: { sum: number; n: number }[] = [];
  const start = (c: { sum: number; n: number }): number => c.sum / c.n;
  order.forEach((index, k) => {
    // Each wanted position, shifted back by its rank, must become non-decreasing.
    let c = { sum: wanted[index] - k * g, n: 1 };
    while (clusters.length > 0 && start(clusters[clusters.length - 1]) >= start(c)) {
      const last = clusters.pop() as { sum: number; n: number };
      c = { sum: last.sum + c.sum, n: last.n + c.n };
    }
    clusters.push(c);
  });
  const top = high - (n - 1) * g;
  const out: number[] = new Array(n);
  let k = 0;
  for (const c of clusters) {
    const at = Math.max(low, Math.min(top, start(c)));
    for (let j = 0; j < c.n; j++, k++) {
      out[order[k]] = at + k * g;
    }
  }
  return out;
}

export interface LabelWish {
  /** The point the label belongs to (on its bar). */
  u: number;
  v: number;
  width: number;
  height: number;
  /** How far down and up the label's own bar runs; its leader starts within. */
  low?: number;
  high?: number;
}

export interface LabelSpot {
  /** Left edge and middle of the label. */
  left: number;
  v: number;
  /** Which side of its own point the label ended up on: 1 right, -1 left. */
  side: 1 | -1;
  /** The height on its bar that the leader starts from. */
  from: number;
}

export interface LabelRoom {
  window: Box;
  /** Things no label may cover (the ghost, the result words). */
  keepOff: readonly Box[];
  /** Space between a label and its own point. */
  gap: number;
  /** The side a label takes when both are free: 1 right, -1 left. */
  side: 1 | -1;
  /** The line the points lie on (the ladder), as u at a height v; labels stand clear of it. */
  rail?: (v: number) => number;
  /** Where each label stood last time, so that it only moves for a reason. */
  previous?: readonly LabelSpot[];
}

/** How far, in label heights, a label may slide up or down to find room. */
const SLIDES = [0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2, 2, -3, 3];

/**
 * Places one label per wish, from the highest down. Each stands wholly below
 * the one before, so no two labels ever overlap, and takes the nearest spot
 * beside its bar that is inside the window and covers neither the bar nor
 * anything to keep clear, sliding up or down the bar if it must. With no such
 * spot it takes the one that covers least.
 */
export function placeLabels(wishes: readonly LabelWish[], room: LabelRoom): LabelSpot[] {
  if (wishes.length === 0) {
    return [];
  }
  const w = room.window;
  const height = Math.max(...wishes.map((x) => x.height));
  const rows = spreadWithin(
    wishes.map((x) => x.v),
    height,
    w.bottom + height / 2,
    w.top - height / 2,
  );
  const order = wishes.map((_, i) => i).sort((a, b) => rows[b] - rows[a] || a - b);
  const out: LabelSpot[] = new Array(wishes.length);
  let ceiling = w.top - height / 2;
  order.forEach((index, k) => {
    const wish = wishes[index];
    // Leave room underneath for the labels still to come.
    const floor = w.bottom + height / 2 + (order.length - 1 - k) * height;
    const was = room.previous ? room.previous[index] : undefined;
    let best: LabelSpot | null = null;
    let bestCost = Infinity;
    for (const slide of SLIDES) {
      const v = Math.min(ceiling, Math.max(floor, rows[index] + slide * height));
      const onBar = Math.max(wish.low ?? wish.v, Math.min(wish.high ?? wish.v, v));
      // What the label stands beside: its bar where its row crosses it.
      const crossing = room.rail ? [room.rail(v - height / 2), room.rail(v + height / 2)] : [];
      const at = room.rail ? room.rail(onBar) : wish.u;
      const from = Math.min(at, ...crossing);
      const to = Math.max(at, ...crossing);
      const beside = (side: number): number =>
        side > 0 ? to + room.gap : from - room.gap - wish.width;
      const clamp = (left: number): number =>
        Math.max(w.left, Math.min(w.right - wish.width, left));
      const lefts = [beside(room.side), beside(-room.side)];
      lefts.push(clamp(lefts[0]), clamp(lefts[1]));
      for (const k2 of room.keepOff) {
        lefts.push(clamp(k2.right + room.gap), clamp(k2.left - room.gap - wish.width));
      }
      for (const left of lefts) {
        const box = { left, right: left + wish.width, bottom: v - height / 2, top: v + height / 2 };
        const side: 1 | -1 = left + wish.width / 2 >= at ? 1 : -1;
        const covered = room.keepOff.reduce((a, x) => a + overlapArea(box, x), 0);
        const lies = box.left < to - 1e-9 && box.right > from + 1e-9;
        const onRail = lies ? Math.min(box.right - from, to - box.left) : 0;
        const moved = was && was.side === side && Math.abs(was.v - v) < height / 4;
        // Covering something kept clear is worst, then leaving the window, then lying on
        // the bar; after that the nearest spot on the preferred side.
        const cost =
          (covered > 1e-9 ? 1e4 + covered * 1e6 : 0) +
          (inside(box, w) ? 0 : 1e3) +
          (lies ? 100 + onRail * 100 : 0) +
          Math.abs(v - wish.v) +
          Math.abs(left + wish.width / 2 - at) * 0.5 +
          (side === room.side ? 0 : height * 0.5) -
          (moved ? height * 0.4 : 0);
        if (cost < bestCost - 1e-9) {
          bestCost = cost;
          best = { left, v, side, from: onBar };
        }
      }
    }
    out[index] = best as unknown as LabelSpot;
    ceiling = out[index].v - height;
  });
  return out;
}

/** A line on the window, from (au, av) to (bu, bv). */
export type Line = readonly [number, number, number, number];

/**
 * Which of `spots` (centres on the window) a banner of `width` by `height`
 * takes: the one it holds if that is still clear, else the first clear one,
 * else the one covering least. It always gets a spot: a warning never hides
 * for want of room.
 */
export function chooseSpot(
  spots: readonly { u: number; v: number }[],
  width: number,
  height: number,
  keepOff: readonly Box[],
  lines: readonly Line[] = [],
  held: number = -1,
): number {
  const cost = (i: number): number => {
    const s = spots[i];
    const box = {
      left: s.u - width / 2,
      right: s.u + width / 2,
      bottom: s.v - height / 2,
      top: s.v + height / 2,
    };
    const covered = keepOff.reduce((a, k) => a + overlapArea(box, k), 0);
    const crossed = lines.filter((l) => segmentHitsBox(l[0], l[1], l[2], l[3], box)).length;
    return covered * 1e3 + (covered > 0 ? 1 : 0) + crossed * 0.1;
  };
  if (held >= 0 && held < spots.length && cost(held) === 0) {
    return held;
  }
  let best = 0;
  let bestCost = Infinity;
  for (let i = 0; i < spots.length; i++) {
    const c = cost(i);
    if (c < bestCost) {
      best = i;
      bestCost = c;
    }
  }
  return best;
}

/** Where a point lies against the window: in it, or off to one side. */
export type Hint = "view" | "up" | "down" | "left" | "right";

/** A point already shown as out of view has to come this far inside before it counts, degrees. */
const HINT_HOLD_DEG = 1.5;

/**
 * Which way to look for a point given in the head's own frame (x right, y up,
 * z behind), against a window of the given half angles.
 */
export function offViewHint(
  p: Xyz,
  halfWidthDeg: number,
  halfHeightDeg: number,
  was: Hint = "view",
): Hint {
  const deg = 180 / Math.PI;
  if (p.z >= -1) {
    if (Math.abs(p.y) > Math.abs(p.x)) return p.y > 0 ? "up" : "down";
    return p.x >= 0 ? "right" : "left";
  }
  const h = Math.atan2(p.x, -p.z) * deg;
  const v = Math.atan2(p.y, -p.z) * deg;
  const hold = was === "view" ? 0 : HINT_HOLD_DEG;
  const overH = Math.abs(h) - (halfWidthDeg - hold);
  const overV = Math.abs(v) - (halfHeightDeg - hold);
  if (overH <= 0 && overV <= 0) return "view";
  if (overV >= overH) return v > 0 ? "up" : "down";
  return h > 0 ? "right" : "left";
}
