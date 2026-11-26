/**
 * Guards that refuse a set-up or a position before any figure is computed.
 * Metres. When a guard fails, evaluation stops: no free fall, clearance,
 * swing or figure (a refused set-up has no meaningful numbers).
 */
import {
    AnchorOutOfReachFailure,
    BeyondEdgeFailure,
    DeckEdge,
    InvalidInputFailure,
    LifelineAnchorFailure,
    Setup,
} from "./Types";
import { Settings, NUMERIC_TOLERANCE_M } from "./Constants";
import { Vec2, dot, isFiniteVec2, normalise } from "./Geometry";

/** Anchor height above the D-ring, h = h_A - h_D, metres (negative when below). */
export function heightAboveDRing(anchorHeight: number, settings: Settings): number {
    return anchorHeight - settings.dRingHeight;
}

/**
 * Non-finite set-up data (anchor or obstacle) is refused rather than replaced
 * by a default: a NaN anchor position read as 0 would put every wearer
 * position under the anchor and could report "Clear".
 */
export function checkSetupInputs(setup: Setup): InvalidInputFailure | null {
    const a = setup.anchor;
    if (!isFiniteVec2(a.position) || !Number.isFinite(a.height)) {
        return { code: "INVALID_INPUT", what: "ANCHOR" };
    }
    for (const o of setup.obstacles) {
        if (!isFiniteVec2(o.position)) {
            return { code: "INVALID_INPUT", what: "OBSTACLE" };
        }
    }
    return null;
}

/** A non-finite wearer position (lost tracking) is refused, never treated as (0, 0). */
export function checkWearerInput(wearer: Vec2): InvalidInputFailure | null {
    return isFiniteVec2(wearer) ? null : { code: "INVALID_INPUT", what: "WEARER_POSITION" };
}

/**
 * Largest horizontal offset r (metres) at which a lanyard of length L still
 * reaches an anchor h above (or below) the D-ring: sqrt(L^2 - h^2), from
 * sqrt(r^2 + h^2) <= L. Null when |h| > L (it cannot reach even at r = 0).
 */
export function lanyardMaxReach(h: number, lanyardLength: number): number | null {
    const hh = Math.abs(h);
    if (hh > lanyardLength + NUMERIC_TOLERANCE_M) {
        return null;
    }
    return Math.sqrt(Math.max(0, lanyardLength * lanyardLength - hh * hh));
}

/** Builds the out-of-reach failure for a lanyard at offset r, or null when it reaches. */
export function checkLanyardReach(h: number, r: number, settings: Settings): AnchorOutOfReachFailure | null {
    const L = settings.lanyardLength;
    const anchorDistance = Math.hypot(h, r);
    if (anchorDistance <= L + NUMERIC_TOLERANCE_M) {
        return null;
    }
    const reach = lanyardMaxReach(h, L);
    return {
        code: "ANCHOR_OUT_OF_REACH",
        heightAboveDRing: h,
        r,
        anchorDistance,
        lanyardLength: L,
        maxReach: reach === null ? 0 : reach,
    };
}

/**
 * Set-up guards, independent of where the wearer stands:
 * - Lanyard on an anchor more than L above the D-ring: ANCHOR_OUT_OF_REACH
 *   (the free fall must not be read as "zero, so fine").
 * - Overhead lifeline on an anchor at or below the D-ring: LIFELINE_NEEDS_OVERHEAD_ANCHOR
 *   (the swing formula needs h > 0; h is never silently treated as 0).
 */
export function checkSetupGuard(
    setup: Setup,
    settings: Settings,
): LifelineAnchorFailure | AnchorOutOfReachFailure | null {
    const h = heightAboveDRing(setup.anchor.height, settings);
    if (setup.connector === "LIFELINE") {
        return h > NUMERIC_TOLERANCE_M ? null : { code: "LIFELINE_NEEDS_OVERHEAD_ANCHOR", heightAboveDRing: h };
    }
    return h > settings.lanyardLength + NUMERIC_TOLERANCE_M ? checkLanyardReach(h, 0, settings) : null;
}

/**
 * Signed distance of `p` from the deck edge, metres: positive on the deck,
 * negative past the edge. Null when the edge has no usable inward direction
 * (then no edge is enforced).
 */
export function edgeSignedDistance(edge: DeckEdge, p: Vec2): number | null {
    const inward = normalise(edge.inward);
    if (inward === null || !isFiniteVec2(edge.point)) {
        return null;
    }
    return dot({ x: p.x - edge.point.x, y: p.y - edge.point.y }, inward);
}

/** True when `p` is on the deck side of the edge (the edge line itself counts as on the deck). */
export function isOnDeck(edge: DeckEdge, p: Vec2): boolean {
    const d = edgeSignedDistance(edge, p);
    return d === null || d >= -NUMERIC_TOLERANCE_M;
}

/** BEYOND_EDGE failure when `p` is past the deck edge, otherwise null. */
export function checkOnDeck(edge: DeckEdge, p: Vec2): BeyondEdgeFailure | null {
    const d = edgeSignedDistance(edge, p);
    return d === null || d >= -NUMERIC_TOLERANCE_M ? null : { code: "BEYOND_EDGE", beyondBy: -d };
}
