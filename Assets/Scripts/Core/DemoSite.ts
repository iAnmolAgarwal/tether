/**
 * The staged demo site from the design brief, as plain data (metres).
 * The scene builds its stand-in geometry from the same numbers.
 */
import { Anchor, Connector, DeckEdge, Obstacle, Setup } from "./Types";

/** Anchor heights above the deck at the work spot, metres. */
export const DEMO_ANCHOR_HEIGHTS = {
    /** A: ring on the deck at the edge. */
    FOOT: 0,
    /** B: ring on a post at D-ring height. */
    POST: 1.52,
    /** C: beam overhead. */
    BEAM: 3.5,
} as const;

/**
 * Distance along the edge from the work spot to the column's NEAR FACE,
 * metres. The obstacle rule triggers at r = 1.00 m, before the lifeline's
 * clearance limit at r = 1.34 m on the 3.0 m deck.
 */
export const DEMO_COLUMN_NEAR_FACE = 1.0;

/** Column radius, metres. Scene choice. */
export const DEMO_COLUMN_RADIUS = 0.15;

/** Column centre along the edge, metres (near face + radius). */
export const DEMO_COLUMN_CENTRE = DEMO_COLUMN_NEAR_FACE + DEMO_COLUMN_RADIUS;

/** Which demo anchor. */
export type DemoAnchor = keyof typeof DEMO_ANCHOR_HEIGHTS;

/** The straight deck edge: the line y = 0, deck on the +y side. */
export const DEMO_EDGE: DeckEdge = { point: { x: 0, y: 0 }, inward: { x: 0, y: 1 } };

/** The steel column beside the edge. */
export function demoColumn(): Obstacle {
    return { position: { x: DEMO_COLUMN_CENTRE, y: 0 }, radius: DEMO_COLUMN_RADIUS, label: "column" };
}

/** The anchor at the work spot (origin) at the named height. */
export function demoAnchor(which: DemoAnchor): Anchor {
    return { position: { x: 0, y: 0 }, height: DEMO_ANCHOR_HEIGHTS[which] };
}

/**
 * Builds a demo {@link Setup}.
 * @param withColumn include the steel column (default true)
 */
export function createDemoSetup(connector: Connector, which: DemoAnchor, withColumn: boolean = true): Setup {
    return {
        connector,
        anchor: demoAnchor(which),
        obstacles: withColumn ? [demoColumn()] : [],
        edge: DEMO_EDGE,
    };
}
