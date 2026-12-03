/**
 * Where the wearer stands against the roof's open edge, and what the one edge
 * warning says: how far, which way it lies and which way to step. Presentation
 * helpers only: the fall-arrest maths (including the core's own edge check in
 * Evaluate) is untouched.
 *
 * Rounding follows the safe-direction rule used everywhere else: a distance
 * still left to the edge is rounded DOWN, a distance past it UP.
 */
import { Vec2 } from "./Geometry";
import { formatMetresDown, formatMetresUp } from "./Messages";

/** An axis-aligned deck slab on the deck plane, metres (core x along the edge, y onto the deck). */
export interface DeckRect {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

/** Where the wearer stands against a deck slab. */
export interface DeckRectStatus {
  /** True when the point is on the slab (edges included). */
  readonly onDeck: boolean;
  /** Distance outside the slab, metres (0 when on it). */
  readonly beyondBy: number;
  /** Distance to the nearest slab edge, metres, when on the slab (0 when off it). */
  readonly toEdge: number;
}

/**
 * Tests a point against a deck slab. Off the slab, `beyondBy` is the straight
 * distance to the slab (so a corner counts diagonally). On it, `toEdge` is the
 * distance to the nearest of the four edges. A non-finite point is off the
 * slab with an infinite distance, so it never reads as safe.
 */
export function deckRectStatus(rect: DeckRect, p: Vec2): DeckRectStatus {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
    return { onDeck: false, beyondBy: Infinity, toEdge: 0 };
  }
  const dx = Math.max(rect.minX - p.x, 0, p.x - rect.maxX);
  const dy = Math.max(rect.minY - p.y, 0, p.y - rect.maxY);
  if (dx > 0 || dy > 0) {
    return { onDeck: false, beyondBy: Math.sqrt(dx * dx + dy * dy), toEdge: 0 };
  }
  const toEdge = Math.min(p.x - rect.minX, rect.maxX - p.x, p.y - rect.minY, rect.maxY - p.y);
  return { onDeck: true, beyondBy: 0, toEdge };
}

/** The point of a deck slab nearest to `p` (the point itself when it is on the slab). */
export function nearestDeckPoint(rect: DeckRect, p: Vec2): Vec2 {
  return {
    x: Math.min(rect.maxX, Math.max(rect.minX, p.x)),
    y: Math.min(rect.maxY, Math.max(rect.minY, p.y)),
  };
}

/** Closer to the edge than this the warning says the wearer is at it, metres. */
export const AT_EDGE_M = 0.05;

/** Which way something lies from where the wearer faces. */
export type Way = "ahead" | "right" | "behind" | "left";

const WAY_DEG: { [K in Way]: number } = { ahead: 0, right: 90, behind: 180, left: -90 };
/** How far past the middle between two ways the answer holds on to the one it had, degrees. */
const WAY_HOLD_DEG = 10;

/**
 * Which way `target` lies for a wearer facing `heading` (both directions on
 * the deck plane: x along the edge, y onto the deck). With `was`, the answer
 * only changes once the new way is clearly nearer, so it never flickers.
 */
export function wayTo(heading: Vec2, target: Vec2, was: Way | null = null): Way {
  const ahead = heading.x * target.x + heading.y * target.y;
  const right = heading.x * target.y - heading.y * target.x;
  const angle = (Math.atan2(right, ahead) * 180) / Math.PI;
  if (!Number.isFinite(angle) || (ahead === 0 && right === 0)) {
    return was ?? "ahead";
  }
  const off = (way: Way): number => Math.abs(((angle - WAY_DEG[way] + 540) % 360) - 180);
  if (was && off(was) <= 45 + WAY_HOLD_DEG) {
    return was;
  }
  const ways: Way[] = ["ahead", "behind", "right", "left"];
  return ways.reduce((best, way) => (off(way) < off(best) ? way : best));
}

/** Near the open edge, at it, or past it. */
export type EdgeLevel = "near" | "at" | "past";

/** What the one edge warning says. */
export interface EdgeWarning {
  readonly level: EdgeLevel;
  /** How far and where: "Roof edge 0.50 m ahead". */
  readonly title: string;
  /** What to do: "Step back". */
  readonly action: string;
  /** Which way safety lies from where the wearer faces (the arrow). */
  readonly way: Way;
}

const STEP: { [K in Way]: string } = {
  ahead: "Step forward",
  behind: "Step back",
  left: "Step left",
  right: "Step right",
};

/** Where the edge lies when safety lies each way. */
const EDGE_WHERE: { [K in Way]: string } = {
  ahead: "behind you",
  behind: "ahead",
  left: "to your right",
  right: "to your left",
};

/**
 * The edge warning for where the wearer stands, or null when the edge is at
 * least `cautionM` away (or the position is unknown, which the core reports
 * itself).
 * @param status the wearer against the roof ({@link deckRectStatus})
 * @param safe which way the roof's inside lies from where the wearer faces
 */
export function edgeWarning(
  status: DeckRectStatus,
  cautionM: number,
  safe: Way,
): EdgeWarning | null {
  if (!status.onDeck) {
    if (!Number.isFinite(status.beyondBy)) {
      return null;
    }
    return {
      level: "past",
      title: "Past the roof edge: " + formatMetresUp(status.beyondBy),
      action: STEP[safe] + " to the roof",
      way: safe,
    };
  }
  if (status.toEdge < AT_EDGE_M) {
    return { level: "at", title: "At roof edge: move away", action: STEP[safe], way: safe };
  }
  if (!(status.toEdge < cautionM)) {
    return null;
  }
  return {
    level: "near",
    title: "Roof edge " + formatMetresDown(status.toEdge) + " " + EDGE_WHERE[safe],
    action: STEP[safe],
    way: safe,
  };
}
