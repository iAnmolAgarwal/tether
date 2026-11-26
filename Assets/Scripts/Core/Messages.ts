/**
 * Short English lines for the warning card (one line on a card about 30 cm
 * wide) and the spoken phrases. Distances are metres shown to two decimals,
 * rounded in the safe direction: anything bad (free fall, shortfall, swing
 * drop) is rounded UP, anything reassuring (spare, a limit) is rounded DOWN,
 * so a shortfall is never understated and spare never overstated.
 */
import { Failure, MessageCode, SwingFailure } from "./Types";
import { roundDownTo, roundUpTo } from "./Units";

function twoDecimals(value: number): string {
    return value.toFixed(2) + " m";
}

/** Shows metres rounded UP to two decimals, for example "0.81 m". */
export function formatMetresUp(metres: number): string {
    return twoDecimals(roundUpTo(metres, 2));
}

/** Shows metres rounded DOWN to two decimals, for example "1.02 m". */
export function formatMetresDown(metres: number): string {
    return twoDecimals(roundDownTo(metres, 2));
}

/** "Short by 0.81 m" (rounded up). */
export function formatShortBy(shortBy: number): string {
    return "Short by " + formatMetresUp(shortBy);
}

/** "Clear, 1.02 m spare" (rounded down; never below 0.00). */
export function formatClear(spare: number): string {
    return "Clear, " + formatMetresDown(Math.max(0, spare)) + " spare";
}

/** "Free fall 3.35 m, limit 1.83 m". */
export function formatFreeFall(freeFall: number, limit: number): string {
    return "Free fall " + formatMetresUp(freeFall) + ", limit " + formatMetresDown(limit);
}

/** Swing line: "Swing hazard: column" for an obstacle, otherwise "Swing drop 1.29 m, limit 1.20 m". */
export function formatSwing(failure: SwingFailure): string {
    if (failure.reasons.indexOf("OBSTACLE") >= 0) {
        const label = failure.obstacle !== null && failure.obstacle.label !== undefined ? failure.obstacle.label : "obstacle";
        return "Swing hazard: " + label;
    }
    return "Swing drop " + formatMetresUp(failure.swingDrop) + ", limit " + formatMetresDown(failure.limit);
}

/** Fixed lines for the codes that carry no numbers. */
export const FIXED_LINES = {
    INVALID_INPUT: "Cannot check: position unknown",
    LIFELINE_NEEDS_OVERHEAD_ANCHOR: "Lifeline needs an overhead anchor",
    ANCHOR_OUT_OF_REACH: "Anchor out of reach",
    BEYOND_EDGE: "Past the deck edge",
} as const;

/** One short card line for one failed check. */
export function formatFailure(failure: Failure): string {
    switch (failure.code) {
        case "INVALID_INPUT":
            return failure.what === "WEARER_POSITION" ? FIXED_LINES.INVALID_INPUT : "Cannot check: set-up data missing";
        case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
            return FIXED_LINES.LIFELINE_NEEDS_OVERHEAD_ANCHOR;
        case "ANCHOR_OUT_OF_REACH":
            return FIXED_LINES.ANCHOR_OUT_OF_REACH;
        case "FREE_FALL_TOO_LONG":
            return formatFreeFall(failure.freeFall, failure.limit);
        case "BEYOND_EDGE":
            return FIXED_LINES.BEYOND_EDGE;
        case "CLEARANCE_SHORT":
            // The swing drop is shown when it is part of the shortfall (lifeline off-centre).
            return failure.swingDrop >= 0.01
                ? formatShortBy(failure.shortBy) + ", swing " + formatMetresUp(failure.swingDrop)
                : formatShortBy(failure.shortBy);
        case "SWING_HAZARD":
            return formatSwing(failure);
    }
}

/** Short spoken phrase for each code (audio cue). */
export const SPOKEN_PHRASES: { readonly [K in MessageCode]: string } = {
    CLEAR: "Clear",
    INVALID_INPUT: "Cannot check",
    LIFELINE_NEEDS_OVERHEAD_ANCHOR: "Needs an overhead anchor",
    ANCHOR_OUT_OF_REACH: "Anchor out of reach",
    FREE_FALL_TOO_LONG: "Free fall too long",
    BEYOND_EDGE: "Past the edge",
    CLEARANCE_SHORT: "Clearance short",
    SWING_HAZARD: "Swing hazard",
};

/** The spoken phrase for a code. */
export function spokenPhrase(code: MessageCode): string {
    return SPOKEN_PHRASES[code];
}

/** The card lines for a set of failures, or the single "Clear" line. */
export function formatLines(failures: readonly Failure[], spare: number | null): string[] {
    if (failures.length > 0) {
        return failures.map(formatFailure);
    }
    return [formatClear(spare === null ? 0 : spare)];
}
