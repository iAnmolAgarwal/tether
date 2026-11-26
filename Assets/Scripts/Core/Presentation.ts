/**
 * Presentation helpers added for the round 3 review fixes. They do not change
 * any check: the fall-arrest maths (including the core's own front-edge check
 * in Evaluate) is untouched. They only (1) measure where the wearer stands
 * against the drawn deck slab, so the scene can say "Past the deck edge" on
 * every side and warn near any edge, and (2) word a compact one-line chip for
 * a warning that is already on the card.
 *
 * Rounding follows the safe-direction rule used everywhere else: a distance
 * past an edge is rounded UP, a distance still left to an edge is rounded DOWN.
 */
import { Failure } from "./Types";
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

/** The caution chip near an edge: "Deck edge 0.25 m away" (rounded down). */
export function formatNearEdge(toEdge: number): string {
  return "Deck edge " + formatMetresDown(Math.max(0, toEdge)) + " away";
}

/**
 * A compact chip for a warning that is on the card, for when the card steps
 * aside (looking over the edge): the card's title and the one number that
 * matters, for example "Clearance short: 0.81 m short" or
 * "Free fall too long: 3.35 m". Codes without a number show the title alone.
 */
export function formatWarningChip(title: string, failure: Failure): string {
  switch (failure.code) {
    case "CLEARANCE_SHORT":
      return title + ": " + formatMetresUp(failure.shortBy) + " short";
    case "FREE_FALL_TOO_LONG":
      return title + ": " + formatMetresUp(failure.freeFall);
    case "BEYOND_EDGE":
      return title + ": " + formatMetresUp(failure.beyondBy);
    case "ANCHOR_OUT_OF_REACH":
      return title + ": " + formatMetresUp(failure.anchorDistance);
    case "SWING_HAZARD":
      if (failure.reasons.indexOf("OBSTACLE") >= 0 && failure.obstacle !== null) {
        const label = failure.obstacle.label !== undefined ? failure.obstacle.label : "obstacle";
        return title + ": " + formatMetresDown(failure.obstacle.reachedAtR) + " to the " + label;
      }
      return title + ": " + formatMetresUp(failure.swingDrop);
    case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
    case "INVALID_INPUT":
      return title;
  }
}
