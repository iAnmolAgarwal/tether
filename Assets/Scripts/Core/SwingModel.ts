/**
 * Swing (pendulum) drop and swing hazards. Metres.
 *
 * The swing check compares the swing drop with the swing-drop limit and looks
 * for obstacles. It never compares with the deck height: for the overhead
 * lifeline the swing drop is part of the required clearance, so a swing that
 * uses up the spare is reported once, as CLEARANCE_SHORT, by the clearance check.
 *
 * Obstacle rule assumptions (this tool's own conservative rule; no published
 * source):
 * - Obstacles are treated as lying in the swing plane at fall height: a
 *   vertical column is assumed to be at whatever height the swinging body passes.
 * - The wearer is a point: body width is ignored (the column radius is the
 *   only size allowance).
 * - The swing is undamped and carries through to the far side, so an obstacle
 *   within r of the point under the anchor in ANY direction is a strike, not
 *   only one between the wearer and the anchor.
 */
import { Connector, ObstacleHit, Setup, SwingReason, SwingResult } from "./Types";
import { Settings, NUMERIC_TOLERANCE_M } from "./Constants";
import { distance, nonNegative } from "./Geometry";
import { heightAboveDRing } from "./Guards";

/**
 * Overhead lifeline swing drop in metres: sqrt(h^2 + r^2) - h, written as
 * r^2 / (sqrt(h^2 + r^2) + h) so it stays accurate for small r.
 * The line locks at length sqrt(h^2 + r^2) and the wearer swings to the bottom,
 * that far below the anchor. Callers must refuse h <= 0 first (guard).
 * @param h anchor height above the D-ring, metres (> 0)
 * @param r horizontal distance from the point under the anchor, metres
 */
export function lifelineSwingDrop(h: number, r: number): number {
    const hh = nonNegative(h);
    const rr = nonNegative(r);
    if (rr === 0) {
        return 0;
    }
    return (rr * rr) / (Math.sqrt(hh * hh + rr * rr) + hh);
}

/**
 * Lanyard swing drop in metres: L - sqrt(L^2 - r^2), for any anchor height
 * within reach. Physics: the lanyard goes taut when the D-ring is
 * sqrt(L^2 - r^2) below the anchor and the swing ends L below it, whatever h
 * is. This also holds for an anchor below the D-ring (only possible with a
 * free-fall rating above L): the wearer free falls past anchor level, goes
 * taut at sqrt(L^2 - r^2) below it and swings down to L below it. The swing
 * drop is therefore the same, and is NOT zero, so it is still held to the
 * swing limit and the obstacle rule. Beyond r = L the wearer cannot be
 * clipped; L is returned as a finite upper bound (evaluate refuses that
 * position with ANCHOR_OUT_OF_REACH first).
 * @param length lanyard length, metres
 * @param r horizontal distance from the point under the anchor, metres
 */
export function lanyardSwingDrop(length: number, r: number): number {
    const len = nonNegative(length);
    const rr = nonNegative(r);
    if (rr >= len) {
        return len;
    }
    if (rr === 0) {
        return 0;
    }
    return (rr * rr) / (len + Math.sqrt(len * len - rr * rr));
}

/** Largest r in metres whose lifeline drop is at most `drop`: sqrt((h + drop)^2 - h^2). */
export function lifelineRadiusForDrop(h: number, drop: number): number {
    const hh = nonNegative(h);
    const d = nonNegative(drop);
    return Math.sqrt(d * (2 * hh + d));
}

/** Largest r in metres whose lanyard drop is at most `drop` (capped at L): sqrt(L^2 - (L - drop)^2). */
export function lanyardRadiusForDrop(length: number, drop: number): number {
    const len = nonNegative(length);
    const d = Math.min(nonNegative(drop), len);
    return Math.sqrt(d * (2 * len - d));
}

/**
 * Swing drop in metres at horizontal distance r for the given connector.
 * Assumes the guards passed (lifeline h > 0; lanyard within reach).
 */
export function swingDropAt(connector: Connector, anchorHeight: number, r: number, settings: Settings): number {
    if (connector === "LIFELINE") {
        return lifelineSwingDrop(heightAboveDRing(anchorHeight, settings), r);
    }
    return lanyardSwingDrop(settings.lanyardLength, r);
}

/** Swing radius in metres at which a swing first reaches a column (distance - radius, at least 0). */
export function obstacleReachRadius(distanceToCentre: number, radius: number): number {
    return Math.max(0, distanceToCentre - nonNegative(radius));
}

/**
 * Finds the obstacle a swing of radius r reaches: any obstacle whose near face
 * is within r of the point under the anchor, on either side (see the
 * assumptions at the top of this file). Returns the nearest one, or null.
 * Obstacle positions must be finite (checked by the guards).
 */
export function findObstacleHit(setup: Setup, r: number): ObstacleHit | null {
    let best: ObstacleHit | null = null;
    for (let index = 0; index < setup.obstacles.length; index++) {
        const o = setup.obstacles[index];
        const d = distance(setup.anchor.position, o.position);
        const reached = obstacleReachRadius(d, o.radius);
        if (nonNegative(r) >= reached && (best === null || reached < best.reachedAtR)) {
            best = {
                index,
                label: o.label,
                position: { x: o.position.x, y: o.position.y },
                distance: d,
                radius: nonNegative(o.radius),
                reachedAtR: reached,
            };
        }
    }
    return best;
}

/**
 * Swing check at horizontal distance r (metres). Fails when the swing drop
 * exceeds the swing-drop limit, or when an obstacle is within r.
 */
export function evaluateSwing(setup: Setup, r: number, settings: Settings): SwingResult {
    const rr = nonNegative(r);
    const drop = swingDropAt(setup.connector, setup.anchor.height, rr, settings);
    const hit = findObstacleHit(setup, rr);
    const reasons: SwingReason[] = [];
    if (hit !== null) {
        reasons.push("OBSTACLE");
    }
    if (drop > settings.swingLimit + NUMERIC_TOLERANCE_M) {
        reasons.push("LIMIT");
    }
    return {
        r: rr,
        drop,
        limit: settings.swingLimit,
        hazard: reasons.length > 0,
        reasons,
        obstacle: hit,
    };
}
