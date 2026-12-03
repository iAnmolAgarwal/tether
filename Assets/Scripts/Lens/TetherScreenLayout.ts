/**
 * TetherScreenLayout: what the wearer sees, worked out on the flat window.
 * Plain TypeScript, no scene and no Lens types, so it is unit tested in Node.
 *
 * Owns: the "is the ghost being watched" test (angle off the gaze and gaze
 * pitch, both with hysteresis), boxes and lines on the window, spreading rows
 * inside limits, and placing labels so that they stay inside the window and
 * off each other and off the things to keep clear.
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
}

export interface LabelSpot {
  /** Left edge and middle of the label. */
  left: number;
  v: number;
  /** Which side of its own point the label ended up on: 1 right, -1 left. */
  side: 1 | -1;
}

export interface LabelRoom {
  window: Box;
  /** Things no label may cover (the ghost, the result words). */
  keepOff: readonly Box[];
  /** Space between a label and its own point. */
  gap: number;
  /** The side a label takes when both are free: 1 right, -1 left. */
  side: 1 | -1;
}

/**
 * Places one label per wish. Rows are spread first, so no two labels ever
 * overlap whatever their sides; then each takes the spot beside its point that
 * stays inside the window and off everything to keep clear, preferring `side`.
 * With no such spot it takes the one that covers least.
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
  return wishes.map((wish, i) => {
    const v = rows[i];
    const clamp = (left: number): number => Math.max(w.left, Math.min(w.right - wish.width, left));
    const beside = (side: number): number =>
      side > 0 ? wish.u + room.gap : wish.u - room.gap - wish.width;
    const tries = [beside(room.side), beside(-room.side), clamp(beside(room.side))];
    for (const k of room.keepOff) {
      tries.push(clamp(k.right + room.gap), clamp(k.left - room.gap - wish.width));
    }
    tries.push(clamp(beside(-room.side)));
    let best = 0;
    let bestCost = Infinity;
    tries.forEach((left, rank) => {
      const box = { left, right: left + wish.width, bottom: v - height / 2, top: v + height / 2 };
      const covered = room.keepOff.reduce((a, k) => a + overlapArea(box, k), 0);
      const own = left < wish.u && wish.u < left + wish.width ? 1 : 0;
      // Covering something kept clear is worst, then leaving the window, then lying on its
      // own bar; after that the nearer spot, in the order tried.
      const cost =
        covered * 1e6 +
        (inside(box, w) ? 0 : 100) +
        own * 10 +
        Math.abs(left + wish.width / 2 - wish.u) +
        rank * 1e-3;
      if (cost < bestCost) {
        bestCost = cost;
        best = left;
      }
    });
    return { left: best, v, side: best + wish.width / 2 >= wish.u ? 1 : -1 };
  });
}
