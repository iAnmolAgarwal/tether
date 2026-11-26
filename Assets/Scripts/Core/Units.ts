/**
 * Unit conversions and display rounding for the T.E.T.H.E.R. core.
 *
 * All core maths is in METRES. Lens Studio world units are CENTIMETRES, so
 * convert only at the scene boundary (reading or writing transforms).
 */

/** Exact definition: metres per international foot. */
export const METRES_PER_FOOT = 0.3048;

/** Centimetres in one metre. */
export const CENTIMETRES_PER_METRE = 100;

/**
 * Slack, in units of the last shown decimal, used by the directional rounding
 * below so floating-point noise does not push a value up or down a step
 * (1.83 + 1.52 is 3.3500000000000005, which must still show as "3.35").
 * 1e-6 hundredths of a metre is 1e-8 m: far below anything physical.
 */
const ROUNDING_SLACK = 1e-6;

/** Converts metres to centimetres (Lens Studio world units). */
export function metresToCentimetres(metres: number): number {
    return metres * CENTIMETRES_PER_METRE;
}

/** Converts centimetres (Lens Studio world units) to metres. */
export function centimetresToMetres(centimetres: number): number {
    return centimetres / CENTIMETRES_PER_METRE;
}

/** Converts feet to metres. */
export function feetToMetres(feet: number): number {
    return feet * METRES_PER_FOOT;
}

/** Converts metres to feet. */
export function metresToFeet(metres: number): number {
    return metres / METRES_PER_FOOT;
}

/**
 * Rounds a number to a fixed count of decimal places (nearest).
 * Never returns negative zero.
 */
export function roundTo(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    const rounded = Math.round(value * factor) / factor;
    return rounded === 0 ? 0 : rounded;
}

/**
 * Rounds UP to `decimals` places (towards +infinity), ignoring floating-point
 * noise. Use for anything whose understatement is unsafe (a shortfall, a free
 * fall, a swing drop). Never returns negative zero.
 */
export function roundUpTo(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    const rounded = Math.ceil(value * factor - ROUNDING_SLACK) / factor;
    return rounded === 0 ? 0 : rounded;
}

/**
 * Rounds DOWN to `decimals` places (towards -infinity), ignoring
 * floating-point noise. Use for anything whose overstatement is unsafe (spare
 * clearance, a limit). Never returns negative zero.
 */
export function roundDownTo(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    const rounded = Math.floor(value * factor + ROUNDING_SLACK) / factor;
    return rounded === 0 ? 0 : rounded;
}
