/**
 * Clearance needed below the deck. Metres. This is the only place the fall is
 * compared with the deck height.
 *
 * Both connectors follow the OSHA Technical Manual (Sec. V Ch. 4) method:
 * free fall + deceleration + D-ring shift/stretch + D-ring height + margin,
 * measured below the D-ring's starting level. Measured below the deck the
 * D-ring height drops out, which is what these functions return.
 */
import { ClearanceResult } from "./Types";
import { Settings, NUMERIC_TOLERANCE_M } from "./Constants";

/**
 * Lanyard clearance in metres: free fall + deceleration + stretch + margin.
 * No swing term: off to one side the lanyard goes taut higher, but the bottom
 * of the swing is still L + deceleration below the anchor, the same depth as
 * a straight-down fall.
 * @param freeFall free-fall distance at r = 0, metres
 */
export function lanyardRequiredClearance(freeFall: number, settings: Settings): number {
    return freeFall + settings.decelerationDistance + settings.harnessStretch + settings.safetyMargin;
}

/**
 * Overhead lifeline clearance in metres: lifeline free fall + lifeline
 * deceleration + stretch + swing drop + margin (OSHA Technical Manual method
 * for a self-retracting device, plus the swing term from a 3M/Capital Safety
 * table).
 * @param swingDrop vertical swing drop, metres (0 directly under the anchor)
 */
export function lifelineRequiredClearance(swingDrop: number, settings: Settings): number {
    return (
        settings.lifelineFreeFall +
        settings.lifelineDeceleration +
        settings.harnessStretch +
        swingDrop +
        settings.safetyMargin
    );
}

/**
 * Turns a required clearance (metres) into a full result: spare, shortfall,
 * pass or fail, and the depth of the figure's feet (required - margin).
 * @param swingDrop the swing drop already inside `required` (0 for the lanyard)
 */
export function buildClearance(required: number, swingDrop: number, settings: Settings): ClearanceResult {
    const spare = settings.deckHeight - required;
    const passes = spare >= -NUMERIC_TOLERANCE_M;
    const feetDepthBelowDeck = Math.max(0, required - settings.safetyMargin);
    return {
        required,
        swingDrop,
        deckHeight: settings.deckHeight,
        spare,
        shortBy: passes ? 0 : -spare,
        passes,
        feetDepthBelowDeck,
        feetBelowFloorBy: Math.max(0, feetDepthBelowDeck - settings.deckHeight),
    };
}
