/**
 * Shared types for the T.E.T.H.E.R. core. Metres throughout; heights are above
 * the deck unless stated.
 */
import { Vec2 } from "./Geometry";

/** Which rope the wearer is clipped on with. */
export type Connector = "LANYARD" | "LIFELINE";

/** An anchor point. */
export interface Anchor {
    /** Position of the point under the anchor, on the deck plane, metres. */
    readonly position: Vec2;
    /** Height of the anchor above the deck, metres (0 = on the deck). */
    readonly height: number;
}

/** A vertical column the wearer could swing into. */
export interface Obstacle {
    /** Column centre on the deck plane, metres. */
    readonly position: Vec2;
    /** Column radius, metres. */
    readonly radius: number;
    /** Short name used in messages, for example "column". */
    readonly label?: string;
}

/** The deck edge as a straight line. */
export interface DeckEdge {
    /** Any point on the edge, metres. */
    readonly point: Vec2;
    /** Vector at right angles to the edge pointing onto the deck (any length). */
    readonly inward: Vec2;
}

/** Everything about the site and rope choice, apart from where the wearer stands. */
export interface Setup {
    readonly connector: Connector;
    readonly anchor: Anchor;
    readonly obstacles: readonly Obstacle[];
    readonly edge: DeckEdge;
}

/** Free-fall check result for a lanyard. */
export interface FreeFallResult {
    /** Free-fall distance, metres. */
    readonly freeFall: number;
    /** Rated limit, metres. */
    readonly limit: number;
    /** Metres over the limit (0 when within). */
    readonly excess: number;
    readonly passes: boolean;
}

/** Clearance check result. */
export interface ClearanceResult {
    /** Clearance needed below the deck, metres. */
    readonly required: number;
    /** Swing drop included in `required`, metres (always 0 for the lanyard). */
    readonly swingDrop: number;
    /** Deck height above the lower level, metres. */
    readonly deckHeight: number;
    /** deckHeight - required, metres (negative when short). */
    readonly spare: number;
    /** Metres short (0 when clear). */
    readonly shortBy: number;
    readonly passes: boolean;
    /** Depth of the figure's feet below the deck, metres (required - margin). */
    readonly feetDepthBelowDeck: number;
    /** How far the feet pass through the lower floor, metres (0 when they do not). */
    readonly feetBelowFloorBy: number;
}

/** Why a swing check failed. */
export type SwingReason = "OBSTACLE" | "LIMIT";

/** Which obstacle a swing would reach. */
export interface ObstacleHit {
    /** Index into `Setup.obstacles`. */
    readonly index: number;
    readonly label: string | undefined;
    /** Column centre on the deck plane, metres (for the out-of-view arrow). */
    readonly position: Vec2;
    /** Centre-to-anchor-point distance, metres. */
    readonly distance: number;
    readonly radius: number;
    /** Swing radius at which the column is reached, metres (distance - radius, at least 0). */
    readonly reachedAtR: number;
}

/** Swing check result at one wearer position. */
export interface SwingResult {
    /** Horizontal distance from the point under the anchor to the wearer, metres. */
    readonly r: number;
    /** Vertical swing drop, metres. */
    readonly drop: number;
    /** Swing-drop limit, metres. */
    readonly limit: number;
    readonly hazard: boolean;
    readonly reasons: readonly SwingReason[];
    /** The nearest obstacle the swing reaches, or null. */
    readonly obstacle: ObstacleHit | null;
}

/** Failure codes, machine readable, in the order they are checked. */
export type FailureCode =
    | "INVALID_INPUT"
    | "LIFELINE_NEEDS_OVERHEAD_ANCHOR"
    | "ANCHOR_OUT_OF_REACH"
    | "FREE_FALL_TOO_LONG"
    | "BEYOND_EDGE"
    | "CLEARANCE_SHORT"
    | "SWING_HAZARD";

/** A failure code, or "CLEAR" when every check passes. Keys messages and spoken phrases. */
export type MessageCode = FailureCode | "CLEAR";

/** A wearer position or anchor value is not a finite number (for example lost tracking). */
export interface InvalidInputFailure {
    readonly code: "INVALID_INPUT";
    readonly what: "WEARER_POSITION" | "ANCHOR" | "OBSTACLE";
}

/** Overhead lifeline on an anchor at or below the D-ring. */
export interface LifelineAnchorFailure {
    readonly code: "LIFELINE_NEEDS_OVERHEAD_ANCHOR";
    /** Anchor height above the D-ring, metres (0 or negative here). */
    readonly heightAboveDRing: number;
}

/** Lanyard cannot reach the anchor from this set-up or from this position. */
export interface AnchorOutOfReachFailure {
    readonly code: "ANCHOR_OUT_OF_REACH";
    /** Anchor height above the D-ring, metres. */
    readonly heightAboveDRing: number;
    /** Horizontal distance from the point under the anchor, metres. */
    readonly r: number;
    /** Straight-line D-ring-to-anchor distance, metres. */
    readonly anchorDistance: number;
    readonly lanyardLength: number;
    /** Largest r the lanyard reaches, metres (0 when it cannot reach at all). */
    readonly maxReach: number;
}

/** Free fall over the rating. Numbers in metres. */
export interface FreeFallFailure {
    readonly code: "FREE_FALL_TOO_LONG";
    readonly freeFall: number;
    readonly limit: number;
}

/** The wearer position is on the drop side of the deck edge. */
export interface BeyondEdgeFailure {
    readonly code: "BEYOND_EDGE";
    /** Metres past the edge line. */
    readonly beyondBy: number;
}

/** Clearance short. Numbers in metres. */
export interface ClearanceFailure {
    readonly code: "CLEARANCE_SHORT";
    readonly required: number;
    readonly deckHeight: number;
    readonly shortBy: number;
    /** Swing drop included in `required` (lifeline); 0 for the lanyard. */
    readonly swingDrop: number;
}

/** Swing hazard: swing-drop limit or an obstacle. Numbers in metres. */
export interface SwingFailure {
    readonly code: "SWING_HAZARD";
    readonly swingDrop: number;
    readonly limit: number;
    readonly r: number;
    readonly reasons: readonly SwingReason[];
    readonly obstacle: ObstacleHit | null;
}

/** One failed check. */
export type Failure =
    | InvalidInputFailure
    | LifelineAnchorFailure
    | AnchorOutOfReachFailure
    | FreeFallFailure
    | BeyondEdgeFailure
    | ClearanceFailure
    | SwingFailure;

/** Data for placing the hanging figure. */
export interface FigurePlacement {
    /** Where the wearer stands now, deck plane, metres. */
    readonly startPosition: Vec2;
    /**
     * Where the figure comes to rest horizontally: under the anchor, at the
     * bottom of the swing, deck plane, metres.
     */
    readonly restPosition: Vec2;
    /** Depth of the feet below the deck, metres (positive is downward). */
    readonly feetDepthBelowDeck: number;
    /** Metres the feet pass through the lower floor (0 when they do not). */
    readonly feetBelowFloorBy: number;
}

/** The single structured result of {@link evaluate}. */
export interface Evaluation {
    /** "clear" when no check failed (and the wearer is on the deck), otherwise "warning". */
    readonly status: "clear" | "warning";
    /** Failed checks in check order. Empty when clear. */
    readonly failures: readonly Failure[];
    /** The code that drives the card, the chime and the voice: the first failure, or "CLEAR". */
    readonly primary: MessageCode;
    /** One short card line per failure, or the single "Clear, x.xx m spare" line. */
    readonly lines: readonly string[];
    /** The first of `lines`. */
    readonly headline: string;
    /** Key for the spoken phrase (same as `primary`). */
    readonly spokenKey: MessageCode;
    /** The spoken phrase, for example "Clearance short". */
    readonly spoken: string;
    /** Horizontal distance from the point under the anchor, metres; null when inputs are invalid. */
    readonly r: number | null;
    /** Free-fall check (lanyard only); null when not run. */
    readonly freeFall: FreeFallResult | null;
    /** Clearance check; null when evaluation stopped before it. */
    readonly clearance: ClearanceResult | null;
    /** Swing check; null when evaluation stopped before it. */
    readonly swing: SwingResult | null;
    /** Spare clearance, metres (negative when short), or null when no clearance was computed. */
    readonly spare: number | null;
    /** Figure placement, or null when no clearance was computed. */
    readonly figure: FigurePlacement | null;
    /** The obstacle behind a swing hazard, for the out-of-view arrow; otherwise null. */
    readonly hazardObstacle: ObstacleHit | null;
}
