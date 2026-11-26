/**
 * Free-fall rule for the 6 ft shock-absorbing lanyard. Metres.
 */
import { FreeFallResult } from "./Types";
import { Settings, NUMERIC_TOLERANCE_M } from "./Constants";

/**
 * Free-fall distance in metres: lanyard length + D-ring height - anchor
 * height (OSHA Technical Manual). This is the worst case, standing at r = 0:
 * off to one side the lanyard goes taut sooner. Never below zero; the set-up
 * guard refuses anchors more than L above the D-ring before this is used, so
 * a zero here never stands for "out of reach".
 * @param anchorHeight anchor height above the deck, metres (finite)
 */
export function computeFreeFall(anchorHeight: number, settings: Settings): number {
    const raw = settings.lanyardLength + settings.dRingHeight - anchorHeight;
    return raw > 0 ? raw : 0;
}

/**
 * Checks the free fall against the lanyard rating (metres). Passes when the
 * free fall does not exceed the rating, with a floating-point tolerance so
 * the anchor-at-D-ring case (exactly 1.83 m) passes.
 * @param anchorHeight anchor height above the deck, metres (finite)
 */
export function checkFreeFall(anchorHeight: number, settings: Settings): FreeFallResult {
    const freeFall = computeFreeFall(anchorHeight, settings);
    const limit = settings.freeFallRating;
    const passes = freeFall <= limit + NUMERIC_TOLERANCE_M;
    return { freeFall, limit, excess: passes ? 0 : freeFall - limit, passes };
}
