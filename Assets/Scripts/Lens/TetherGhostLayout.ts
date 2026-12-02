/**
 * TetherGhostLayout: the drawing geometry of the fall ghost. Plain TypeScript,
 * no scene and no Lens types, so it is unit tested in Node.
 *
 * Owns: cutting the measured fall ladder into bars (split at the floor and at
 * a rated free-fall limit), the path of the swinging ghost (drawn from the
 * core's swing radius, swing drop and column distance), and keeping ladder
 * labels from overlapping.
 * Must not: compute any fall-arrest quantity. Every length it is given comes
 * from Core/; it only arranges them.
 */

/** What a ladder bar stands for (it picks the colour). */
export type BarKind = string;

/** One bar of the measured fall ladder, metres below the deck. */
export interface LadderBar {
  top: number;
  bottom: number;
  kind: BarKind;
}

export interface LadderInput {
  /** The fall's segments in order from deck level down (core clearanceBreakdown). */
  segments: readonly { key: string; metres: number }[];
  /** The lower floor, metres below the deck. */
  floorDepth: number;
  /** A rated free-fall limit, metres below the deck, or null. */
  limit: number | null;
}

/**
 * The ladder's bars: one per segment, then the spare down to the floor. Anything
 * below the floor is the shortfall ("short"); a segment's part past the rated
 * limit is "over".
 */
export function ladderBars(input: LadderInput): LadderBar[] {
  const out: LadderBar[] = [];
  const floor = input.floorDepth;
  const cut = (top: number, bottom: number, kind: BarKind): void => {
    if (bottom - top > 1e-6) {
      out.push({ top, bottom, kind });
    }
  };
  let at = 0;
  for (const s of input.segments) {
    const end = at + Math.max(0, s.metres);
    const edges = [at, end];
    if (floor > at && floor < end) edges.push(floor);
    if (input.limit !== null && input.limit > at && input.limit < end) edges.push(input.limit);
    edges.sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i++) {
      const mid = (edges[i] + edges[i + 1]) / 2;
      const kind =
        mid > floor ? "short" : input.limit !== null && mid > input.limit ? "over" : s.key;
      cut(edges[i], edges[i + 1], kind);
    }
    at = end;
  }
  if (input.limit === null) {
    cut(at, floor, "spare");
  }
  return out;
}

/** The path of the swinging ghost in the plane along the edge. */
export interface SwingPlan {
  /** Swing radius from the core, metres: the swing starts this far to the far side. */
  r: number;
  /** The core's swing drop at that radius, metres. */
  drop: number;
  /** Radius of the arc through the two ends and the bottom, metres (Infinity when flat). */
  pendulum: number;
  /** Where the swing stops, metres from under the anchor towards the strike side. */
  end: number;
  /** True when a column stops it. */
  strikes: boolean;
}

/**
 * Plans the swing from the core's numbers. `u` runs along the edge from under
 * the anchor, positive towards the column: the ghost starts at -r and swings to
 * +r, unless a column's face (at `reach`) stops it first. `halfBody` is the
 * drawn figure's half width, so its side, not its middle, meets the face.
 */
export function planSwing(
  r: number,
  drop: number,
  reach: number | null,
  halfBody: number,
): SwingPlan {
  const rr = Math.max(0, r);
  const d = Math.max(0, drop);
  // The circle through (0, 0) and (±r, drop): R - sqrt(R^2 - r^2) = drop.
  const pendulum = d > 1e-6 ? (rr * rr + d * d) / (2 * d) : Infinity;
  const strikes = reach !== null && reach <= rr + 1e-9;
  const end = strikes ? Math.max(-rr, Math.min(rr, (reach as number) - halfBody)) : rr;
  return { r: rr, drop: d, pendulum, end, strikes };
}

/** Height of the swing path above its bottom at `u`, metres: 0 under the anchor, `drop` at ±r. */
export function swingRise(plan: SwingPlan, u: number): number {
  if (!Number.isFinite(plan.pendulum)) {
    return 0;
  }
  const x = Math.max(-plan.r, Math.min(plan.r, u));
  return plan.pendulum - Math.sqrt(Math.max(0, plan.pendulum * plan.pendulum - x * x));
}

/** Share of the loop spent swinging before the strike; the rest holds on the impact. */
export const SWING_SHARE = 0.55;
/** The loop restarts after this share (a short blank beat before the next swing). */
export const HOLD_END = 0.96;

/**
 * Where the ghost is at `phase` (0..1) of the loop. With a strike it swings
 * from -r to the column like a pendulum and holds there; without one it swings
 * to +r and back. `impact` runs 0..1 while it holds on the column, else -1.
 */
export function swingAt(plan: SwingPlan, phase: number): { u: number; impact: number } {
  const p = Math.max(0, Math.min(1, phase));
  if (plan.r < 1e-6) {
    return { u: 0, impact: -1 };
  }
  if (!plan.strikes) {
    return { u: -plan.r * Math.cos(2 * Math.PI * p), impact: -1 };
  }
  const stop = Math.acos(Math.max(-1, Math.min(1, -plan.end / plan.r))) / Math.PI;
  if (p < SWING_SHARE) {
    // From rest at -r, still gathering speed when it hits.
    return { u: -plan.r * Math.cos(Math.PI * stop * (p / SWING_SHARE)), impact: -1 };
  }
  return { u: plan.end, impact: Math.min(1, (p - SWING_SHARE) / (HOLD_END - SWING_SHARE)) };
}

/**
 * Moves label centres apart along one axis so none is nearer than `gap` to its
 * neighbour, keeping their order and staying as close as it can to where each
 * wanted to be. Input in any order; the result matches it index for index.
 */
export function spreadLabels(wanted: readonly number[], gap: number): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b] || a - b);
  // Pool adjacent clusters: each cluster sits centred on the mean of what its labels want.
  const clusters: { sum: number; n: number }[] = [];
  const start = (c: { sum: number; n: number }): number => c.sum / c.n;
  order.forEach((index, k) => {
    // Each wanted position, shifted back by its rank, must become non-decreasing.
    let c = { sum: wanted[index] - k * gap, n: 1 };
    while (clusters.length > 0 && start(clusters[clusters.length - 1]) >= start(c)) {
      const last = clusters.pop() as { sum: number; n: number };
      c = { sum: last.sum + c.sum, n: last.n + c.n };
    }
    clusters.push(c);
  });
  const out: number[] = new Array(wanted.length);
  let k = 0;
  for (const c of clusters) {
    for (let j = 0; j < c.n; j++, k++) {
      out[order[k]] = start(c) + k * gap;
    }
  }
  return out;
}
