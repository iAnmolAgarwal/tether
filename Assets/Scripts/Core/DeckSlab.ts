/**
 * Where the wearer stands against the drawn deck slab, for the scene's edge
 * feedback: "Past the deck edge" on every side, a caution near any edge, and
 * the nearest point of the deck to point back to. Presentation helpers only:
 * the fall-arrest maths (including the core's own front-edge check in
 * Evaluate) is untouched.
 *
 * Rounding follows the safe-direction rule used everywhere else: a distance
 * still left to an edge is rounded DOWN.
 */
import { Vec2 } from "./Geometry";
import { formatMetresDown } from "./Messages";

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

/** Closer to an edge than this the caution says the wearer is at it, metres. */
export const AT_EDGE_M = 0.05;

/**
 * The caution chip near an edge: "Roof edge 0.25 m away" (rounded down), and
 * within {@link AT_EDGE_M} of it "At roof edge: move away".
 */
export function formatNearEdge(toEdge: number): string {
  return toEdge < AT_EDGE_M
    ? "At roof edge: move away"
    : "Roof edge " + formatMetresDown(toEdge) + " away";
}
