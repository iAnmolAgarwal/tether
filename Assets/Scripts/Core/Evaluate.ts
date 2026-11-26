/**
 * The single entry point: evaluate every check at one wearer position.
 */
import {
    ClearanceResult,
    Evaluation,
    Failure,
    FigurePlacement,
    FreeFallResult,
    MessageCode,
    ObstacleHit,
    Setup,
    SwingResult,
} from "./Types";
import { Settings, resolveSettings } from "./Constants";
import { Vec2, distance } from "./Geometry";
import { checkFreeFall } from "./FreeFallRule";
import { buildClearance, lanyardRequiredClearance, lifelineRequiredClearance } from "./ClearanceModel";
import { evaluateSwing, lifelineSwingDrop } from "./SwingModel";
import {
    checkLanyardReach,
    checkOnDeck,
    checkSetupGuard,
    checkSetupInputs,
    checkWearerInput,
    heightAboveDRing,
} from "./Guards";
import { formatLines, spokenPhrase } from "./Messages";

interface Parts {
    readonly failures: readonly Failure[];
    readonly r: number | null;
    readonly freeFall: FreeFallResult | null;
    readonly clearance: ClearanceResult | null;
    readonly swing: SwingResult | null;
    readonly figure: FigurePlacement | null;
}

function finish(p: Parts): Evaluation {
    const first = p.failures[0];
    const primary: MessageCode = first === undefined ? "CLEAR" : first.code;
    const spare = p.clearance === null ? null : p.clearance.spare;
    const lines = formatLines(p.failures, spare);
    let hazardObstacle: ObstacleHit | null = null;
    for (const f of p.failures) {
        if (f.code === "SWING_HAZARD" && f.obstacle !== null) {
            hazardObstacle = f.obstacle;
        }
    }
    return {
        status: p.failures.length === 0 ? "clear" : "warning",
        failures: p.failures,
        primary,
        lines,
        headline: lines[0],
        spokenKey: primary,
        spoken: spokenPhrase(primary),
        r: p.r,
        freeFall: p.freeFall,
        clearance: p.clearance,
        swing: p.swing,
        spare,
        figure: p.figure,
        hazardObstacle,
    };
}

function stop(failure: Failure, r: number | null, freeFall: FreeFallResult | null = null): Evaluation {
    return finish({ failures: [failure], r, freeFall, clearance: null, swing: null, figure: null });
}

/**
 * Runs every check for a wearer standing at `wearerPosition` (deck-plane
 * metres) and returns one result with status, failures, card lines, spoken
 * phrase, figure placement and the obstacle to point at.
 *
 * Order, and when evaluation stops (no clearance, swing or figure after a stop):
 * 1. INVALID_INPUT: non-finite wearer, anchor or obstacle data. Stops.
 * 2. Set-up guards: LIFELINE_NEEDS_OVERHEAD_ANCHOR (anchor at or below the
 *    D-ring), ANCHOR_OUT_OF_REACH (lanyard anchor more than L above the D-ring). Stops.
 * 3. Lanyard free fall over the rating: FREE_FALL_TOO_LONG. Stops (the
 *    deceleration distance is only rated up to that free fall).
 * 4. BEYOND_EDGE: the position is past the deck edge. Stops.
 * 5. Lanyard cannot reach the anchor from here, sqrt(r^2 + h^2) > L:
 *    ANCHOR_OUT_OF_REACH. Stops.
 * 6. CLEARANCE_SHORT: the only comparison with the deck height. For the
 *    lifeline the swing drop at this position is inside the required
 *    clearance and in the failure's numbers.
 * 7. SWING_HAZARD: swing drop over the swing limit, or an obstacle within r.
 *
 * @param settings optional overrides of deck height, swing limit and allowances (metres)
 */
export function evaluate(setup: Setup, wearerPosition: Vec2, settings: Partial<Settings> = {}): Evaluation {
    const s = resolveSettings(settings);

    const badWearer = checkWearerInput(wearerPosition);
    if (badWearer !== null) {
        return stop(badWearer, null);
    }
    const badSetup = checkSetupInputs(setup);
    if (badSetup !== null) {
        return stop(badSetup, null);
    }
    const r = distance(setup.anchor.position, wearerPosition);
    const guard = checkSetupGuard(setup, s);
    if (guard !== null) {
        return stop(guard.code === "ANCHOR_OUT_OF_REACH" ? { ...guard, r } : guard, r);
    }

    const h = heightAboveDRing(setup.anchor.height, s);
    let freeFall: FreeFallResult | null = null;
    if (setup.connector === "LANYARD") {
        freeFall = checkFreeFall(setup.anchor.height, s);
        if (!freeFall.passes) {
            return stop({ code: "FREE_FALL_TOO_LONG", freeFall: freeFall.freeFall, limit: freeFall.limit }, r, freeFall);
        }
    }

    const offDeck = checkOnDeck(setup.edge, wearerPosition);
    if (offDeck !== null) {
        return stop(offDeck, r, freeFall);
    }

    let clearance: ClearanceResult;
    if (setup.connector === "LANYARD" && freeFall !== null) {
        const reach = checkLanyardReach(h, r, s);
        if (reach !== null) {
            return stop(reach, r, freeFall);
        }
        clearance = buildClearance(lanyardRequiredClearance(freeFall.freeFall, s), 0, s);
    } else {
        const drop = lifelineSwingDrop(h, r);
        clearance = buildClearance(lifelineRequiredClearance(drop, s), drop, s);
    }

    const failures: Failure[] = [];
    if (!clearance.passes) {
        failures.push({
            code: "CLEARANCE_SHORT",
            required: clearance.required,
            deckHeight: clearance.deckHeight,
            shortBy: clearance.shortBy,
            swingDrop: clearance.swingDrop,
        });
    }
    const swing = evaluateSwing(setup, r, s);
    if (swing.hazard) {
        failures.push({
            code: "SWING_HAZARD",
            swingDrop: swing.drop,
            limit: swing.limit,
            r: swing.r,
            reasons: swing.reasons,
            obstacle: swing.obstacle,
        });
    }

    return finish({
        failures,
        r,
        freeFall,
        clearance,
        swing,
        figure: {
            startPosition: { x: wearerPosition.x, y: wearerPosition.y },
            restPosition: { x: setup.anchor.position.x, y: setup.anchor.position.y },
            feetDepthBelowDeck: clearance.feetDepthBelowDeck,
            feetBelowFloorBy: clearance.feetBelowFloorBy,
        },
    });
}
