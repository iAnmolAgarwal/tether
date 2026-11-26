/**
 * Small 2D geometry and numeric-safety helpers. Metres throughout.
 * The deck plane is described by plain (x, y) coordinates; heights are separate numbers.
 */

/** A point or vector on the deck plane, in metres. */
export interface Vec2 {
    readonly x: number;
    readonly y: number;
}

/** Builds a {@link Vec2} from metres. */
export function vec2(x: number, y: number): Vec2 {
    return { x, y };
}

/** Returns `value` if it is a finite number, otherwise `fallback`. */
export function finiteOr(value: number, fallback: number): number {
    return Number.isFinite(value) ? value : fallback;
}

/** Returns `value` clamped to zero or above; non-finite input becomes 0. */
export function nonNegative(value: number): number {
    return Number.isFinite(value) && value > 0 ? value : 0;
}

/** True when both coordinates are finite numbers. */
export function isFiniteVec2(v: Vec2): boolean {
    return Number.isFinite(v.x) && Number.isFinite(v.y);
}

/**
 * Straight-line distance between two deck-plane points, in metres. Callers
 * must check {@link isFiniteVec2} first; non-finite input gives NaN, never a
 * silent 0 (a NaN treated as 0 would put the wearer under the anchor).
 */
export function distance(a: Vec2, b: Vec2): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Dot product of two deck-plane vectors. */
export function dot(a: Vec2, b: Vec2): number {
    return a.x * b.x + a.y * b.y;
}

/** Returns `v` scaled to length 1, or null when `v` has no usable length. */
export function normalise(v: Vec2): Vec2 | null {
    const length = Math.hypot(v.x, v.y);
    if (!Number.isFinite(length) || length === 0) {
        return null;
    }
    return { x: v.x / length, y: v.y / length };
}
