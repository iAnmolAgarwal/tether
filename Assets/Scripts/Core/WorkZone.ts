/**
 * Work zone: the region of the deck where every check passes, drawn as a line
 * on the floor. Recompute when the setup or settings change (not every frame);
 * use {@link createPositionChecker} for the per-frame test.
 *
 * The zone is a disc around the point under the anchor (radius from
 * {@link safeRadius}) intersected with the deck side of the edge. Both
 * {@link computeWorkZone} and {@link createPositionChecker} treat positions
 * past the edge as outside, and the checker agrees with
 * `evaluate(...).status === "clear"` except within floating-point distance of
 * the boundary.
 */
import { Setup } from "./Types";
import {
    Settings,
    NUMERIC_TOLERANCE_M,
    ZONE_DEFAULT_MAX_RADIUS_M,
    ZONE_DEFAULT_SAMPLES,
    resolveSettings,
} from "./Constants";
import { Vec2, distance, dot, finiteOr, isFiniteVec2, normalise } from "./Geometry";
import { checkFreeFall } from "./FreeFallRule";
import { lanyardRequiredClearance, lifelineRequiredClearance } from "./ClearanceModel";
import { lanyardRadiusForDrop, lifelineRadiusForDrop, obstacleReachRadius } from "./SwingModel";
import { checkSetupGuard, checkSetupInputs, edgeSignedDistance, heightAboveDRing, isOnDeck, lanyardMaxReach } from "./Guards";

/** What ends the safe zone. */
export type ZoneLimit =
    | "INVALID_INPUT"
    | "LIFELINE_NEEDS_OVERHEAD_ANCHOR"
    | "ANCHOR_OUT_OF_REACH"
    | "FREE_FALL_TOO_LONG"
    | "CLEARANCE_SHORT"
    | "SWING_LIMIT"
    | "OBSTACLE"
    | "BEYOND_EDGE"
    | "UNBOUNDED";

/** The distance around the point under the anchor within which every check passes. */
export interface SafeRadius {
    /** Radius in metres (Infinity when unbounded, 0 when empty). */
    readonly radius: number;
    /** True when even the point under the anchor fails. */
    readonly empty: boolean;
    /** True when positions exactly at `radius` still pass. */
    readonly closed: boolean;
    /** The binding limit (or the failing check when empty). */
    readonly limitedBy: ZoneLimit;
}

/**
 * Largest horizontal distance r (metres) from the point under the anchor at
 * which every check still passes, in closed form, ignoring the deck edge.
 * Free fall and lanyard clearance do not depend on r, so they either empty the
 * zone or leave it to the reach, swing and obstacle limits.
 */
export function safeRadius(setup: Setup, settings: Partial<Settings> = {}): SafeRadius {
    const s = resolveSettings(settings);
    const empty = (limitedBy: ZoneLimit): SafeRadius => ({ radius: 0, empty: true, closed: false, limitedBy });
    if (checkSetupInputs(setup) !== null) {
        return empty("INVALID_INPUT");
    }
    const guard = checkSetupGuard(setup, s);
    if (guard !== null) {
        return empty(guard.code);
    }
    const h = heightAboveDRing(setup.anchor.height, s);
    let radius = Infinity;
    let closed = true;
    let limitedBy: ZoneLimit = "UNBOUNDED";
    const consider = (candidate: number, isClosed: boolean, why: ZoneLimit): void => {
        if (candidate < radius || (candidate === radius && closed && !isClosed)) {
            radius = candidate;
            closed = isClosed;
            limitedBy = why;
        }
    };

    if (setup.connector === "LANYARD") {
        const ff = checkFreeFall(setup.anchor.height, s);
        if (!ff.passes) {
            return empty("FREE_FALL_TOO_LONG");
        }
        if (s.deckHeight - lanyardRequiredClearance(ff.freeFall, s) < -NUMERIC_TOLERANCE_M) {
            return empty("CLEARANCE_SHORT");
        }
        const reach = lanyardMaxReach(h, s.lanyardLength);
        consider(reach === null ? 0 : reach, true, "ANCHOR_OUT_OF_REACH");
        if (s.swingLimit < s.lanyardLength) {
            consider(lanyardRadiusForDrop(s.lanyardLength, s.swingLimit), true, "SWING_LIMIT");
        }
    } else {
        const spare0 = s.deckHeight - lifelineRequiredClearance(0, s);
        if (spare0 < -NUMERIC_TOLERANCE_M) {
            return empty("CLEARANCE_SHORT");
        }
        consider(lifelineRadiusForDrop(h, s.swingLimit), true, "SWING_LIMIT");
        consider(lifelineRadiusForDrop(h, Math.max(0, spare0)), true, "CLEARANCE_SHORT");
    }

    for (const o of setup.obstacles) {
        const reached = obstacleReachRadius(distance(setup.anchor.position, o.position), o.radius);
        if (reached <= 0) {
            return empty("OBSTACLE");
        }
        consider(reached, false, "OBSTACLE");
    }
    return { radius, empty: false, closed, limitedBy };
}

/** One vertex of the drawn zone boundary. */
export interface ZoneSample {
    /** The boundary point on the deck plane, metres. */
    readonly point: Vec2;
    /** What stops the zone at this vertex. */
    readonly limitedBy: ZoneLimit | "EDGE" | "MAX_RADIUS";
}

/** Options for {@link computeWorkZone}. */
export interface WorkZoneOptions {
    /** Number of points around the full circle before clipping (at least 8). Default 72. */
    readonly samples?: number;
    /** Cap on the radius in metres, for unbounded zones. Default 6. */
    readonly maxRadius?: number;
}

/** The computed zone. */
export interface WorkZone {
    /** The point under the anchor, metres. */
    readonly center: Vec2;
    /** True when no position on the deck passes. */
    readonly empty: boolean;
    /** The binding limit (or the failing check when empty). */
    readonly limitedBy: ZoneLimit;
    /** Safe radius around the centre before clipping to the deck, capped at `maxRadius`, metres. */
    readonly radius: number;
    /** Boundary vertices, anticlockwise, clipped to the deck side of the edge. Empty when the zone is empty. */
    readonly samples: readonly ZoneSample[];
    /** Closed boundary polyline (first point repeated at the end), metres. Empty when the zone is empty. */
    readonly polyline: readonly Vec2[];
    /**
     * Boundary distance in metres from the centre along a direction (radians,
     * 0 along +x), clipped at the deck edge. 0 when the zone is empty or the
     * centre is itself past the edge (the zone then does not surround it).
     */
    radiusAt(angle: number): number;
}

function sameish(a: Vec2, b: Vec2): boolean {
    return Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
}

/**
 * Returns the boundary of the region where every check passes: a circle
 * sampled at `samples` points, clipped to the deck side of the edge (one-plane
 * Sutherland-Hodgman), so the line runs along the edge where the disc crosses it.
 * Cost is O(samples) after one closed-form radius calculation.
 */
export function computeWorkZone(setup: Setup, settings: Partial<Settings> = {}, options: WorkZoneOptions = {}): WorkZone {
    const count = Math.max(8, Math.floor(finiteOr(options.samples ?? ZONE_DEFAULT_SAMPLES, ZONE_DEFAULT_SAMPLES)));
    const cap = Math.max(0, finiteOr(options.maxRadius ?? ZONE_DEFAULT_MAX_RADIUS_M, ZONE_DEFAULT_MAX_RADIUS_M));
    const safe = safeRadius(setup, settings);
    const center: Vec2 = isFiniteVec2(setup.anchor.position) ? { x: setup.anchor.position.x, y: setup.anchor.position.y } : { x: 0, y: 0 };
    const emptyZone = (limitedBy: ZoneLimit): WorkZone => ({
        center,
        empty: true,
        limitedBy,
        radius: 0,
        samples: [],
        polyline: [],
        radiusAt: (): number => 0,
    });
    if (safe.empty) {
        return emptyZone(safe.limitedBy);
    }
    const radius = Math.min(safe.radius, cap);
    const circleBy: ZoneSample["limitedBy"] = safe.radius <= cap ? safe.limitedBy : "MAX_RADIUS";
    const inside = (p: Vec2): boolean => isOnDeck(setup.edge, p);
    const signed = (p: Vec2): number => {
        const d = edgeSignedDistance(setup.edge, p);
        return d === null ? 1 : d;
    };

    const ring: ZoneSample[] = [];
    for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i) / count;
        ring.push({ point: { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }, limitedBy: circleBy });
    }
    const clipped: ZoneSample[] = [];
    const add = (sample: ZoneSample): void => {
        const last = clipped[clipped.length - 1];
        if (last === undefined || !sameish(last.point, sample.point)) {
            clipped.push(sample);
        }
    };
    for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const aIn = inside(a.point);
        const bIn = inside(b.point);
        if (aIn) {
            add(a);
        }
        if (aIn !== bIn) {
            const da = signed(a.point);
            const db = signed(b.point);
            const t = da / (da - db);
            add({ point: { x: a.point.x + t * (b.point.x - a.point.x), y: a.point.y + t * (b.point.y - a.point.y) }, limitedBy: "EDGE" });
        }
    }
    if (clipped.length > 1 && sameish(clipped[0].point, clipped[clipped.length - 1].point)) {
        clipped.pop();
    }
    if (clipped.length < 3) {
        return emptyZone("BEYOND_EDGE");
    }
    const polyline: Vec2[] = clipped.map((c) => c.point);
    polyline.push(clipped[0].point);

    const inward = normalise(setup.edge.inward);
    const centreHeight = edgeSignedDistance(setup.edge, center);
    const radiusAt = (angle: number): number => {
        if (centreHeight !== null && centreHeight < -NUMERIC_TOLERANCE_M) {
            return 0;
        }
        let r = radius;
        if (inward !== null && centreHeight !== null) {
            const toward = dot({ x: Math.cos(angle), y: Math.sin(angle) }, inward);
            if (toward < 0) {
                r = Math.min(r, Math.max(0, centreHeight) / -toward);
            }
        }
        return r;
    };
    return { center, empty: false, limitedBy: safe.limitedBy, radius, samples: clipped, polyline, radiusAt };
}

/**
 * Builds a fast per-position test for use every frame: precomputes the safe
 * radius once, then each call is one distance, one edge test and one
 * comparison. Positions past the deck edge, and non-finite positions, are
 * outside. Agrees with `evaluate(...).status === "clear"` except within
 * floating-point distance of the boundary.
 */
export function createPositionChecker(setup: Setup, settings: Partial<Settings> = {}): (wearer: Vec2) => boolean {
    const safe = safeRadius(setup, settings);
    const center = setup.anchor.position;
    return (wearer: Vec2): boolean => {
        if (safe.empty || !isFiniteVec2(wearer) || !isOnDeck(setup.edge, wearer)) {
            return false;
        }
        const r = distance(center, wearer);
        return safe.closed ? r <= safe.radius + NUMERIC_TOLERANCE_M : r < safe.radius;
    };
}
