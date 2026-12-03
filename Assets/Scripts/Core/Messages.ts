/**
 * Short English lines for the warning card (one line on a card about 30 cm
 * wide), its titles and the tone each result takes. Distances are metres shown to two decimals,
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
    const label =
      failure.obstacle !== null && failure.obstacle.label !== undefined
        ? failure.obstacle.label
        : "obstacle";
    return "Swing hazard: " + label;
  }
  return (
    "Swing drop " + formatMetresUp(failure.swingDrop) + ", limit " + formatMetresDown(failure.limit)
  );
}

/** Fixed lines for the codes that carry no numbers. */
export const FIXED_LINES = {
  INVALID_INPUT: "Cannot check: position unknown",
  LIFELINE_NEEDS_OVERHEAD_ANCHOR: "Lifeline needs an overhead anchor",
  ANCHOR_OUT_OF_REACH: "Anchor out of reach",
  BEYOND_EDGE: "Past the roof edge",
} as const;

/** One short card line for one failed check. */
export function formatFailure(failure: Failure): string {
  switch (failure.code) {
    case "INVALID_INPUT":
      return failure.what === "WEARER_POSITION"
        ? FIXED_LINES.INVALID_INPUT
        : "Cannot check: set-up data missing";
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

/** The card title for each code. */
export const CARD_TITLES: { readonly [K in MessageCode]: string } = {
  CLEAR: "Clear",
  INVALID_INPUT: "Cannot check",
  LIFELINE_NEEDS_OVERHEAD_ANCHOR: "Needs an overhead anchor",
  ANCHOR_OUT_OF_REACH: "Anchor out of reach",
  FREE_FALL_TOO_LONG: "Free fall too long",
  BEYOND_EDGE: "Past the edge",
  CLEARANCE_SHORT: "Clearance short",
  SWING_HAZARD: "Swing hazard",
};

/** How urgent a sound is: one short tone for each. */
export type Severity = "clear" | "caution" | "warning" | "alert";

/**
 * The tone a result takes: Clear, past the roof edge (alert), or any failed or
 * unchecked set-up (warning). The caution tone belongs to the approach to the
 * edge, which is not a result code.
 */
export function severityOf(code: MessageCode): Severity {
  if (code === "CLEAR") {
    return "clear";
  }
  return code === "BEYOND_EDGE" ? "alert" : "warning";
}

/** The card lines for a set of failures, or the single "Clear" line. */
export function formatLines(failures: readonly Failure[], spare: number | null): string[] {
  if (failures.length > 0) {
    return failures.map(formatFailure);
  }
  return [formatClear(spare === null ? 0 : spare)];
}

// ---------------------------------------------------------------------------
// Presentation helpers added for the v2 card and sources pages
// (docs/visual-direction.md sections 5 and 9). They only reword values the
// checks already produced; rounding follows the same safe-direction rule.
// ---------------------------------------------------------------------------

/** Card title while the model is still moving to a new set-up's result (no verdict yet). */
export const CHECKING_TITLE = "Checking the change";

/** Second card line when a position cannot be checked because tracking was lost. */
export const LOST_POSITION_DETAIL = "Position lost. Stand still.";

/** "0.41 m spare" (rounded down; never below 0.00). */
export function formatSpare(spare: number): string {
  return formatMetresDown(Math.max(0, spare)) + " spare";
}

/** Card title for a code ("Clear", "Clearance short", ...). */
export function cardTitle(code: MessageCode): string {
  return CARD_TITLES[code];
}

/** The result in large words at the floor under the fall ghost, with its figure beneath. */
export interface FloorResult {
  readonly words: string;
  readonly detail: string;
}

/** What {@link formatFloorResult} reads of a clearance result (see ClearanceResult). */
interface FloorClearance {
  readonly passes: boolean;
  readonly spare: number;
  readonly shortBy: number;
  readonly feetBelowFloorBy: number;
}

/**
 * Says the outcome first and the figure second. The clearance needed already
 * includes the safety margin, so spare is room beyond that margin; and a short
 * result only reaches the floor when the feet end below it. Otherwise the fall
 * stops above the floor, inside the margin, by the amount it is short.
 */
export function formatFloorResult(c: FloorClearance): FloorResult {
  if (c.passes) {
    return {
      words: CARD_TITLES.CLEAR,
      detail: formatMetresDown(Math.max(0, c.spare)) + " beyond the safety margin",
    };
  }
  if (c.feetBelowFloorBy > 0) {
    return { words: "Hits the floor", detail: "Needs " + formatMetresUp(c.shortBy) + " more room" };
  }
  return {
    words: "Too close to the floor",
    detail: formatMetresUp(c.shortBy) + " inside the safety margin",
  };
}

function capitalise(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The card's second line for one failed check: the numbers without the
 * title's words. For example "3.35 m, limit 1.83 m" under "Free fall too long".
 */
export function formatDetail(failure: Failure): string {
  switch (failure.code) {
    case "INVALID_INPUT":
      return failure.what === "WEARER_POSITION" ? LOST_POSITION_DETAIL : "Set-up data missing";
    case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
      return failure.heightAboveDRing > -0.005
        ? "Anchor level with your D-ring"
        : "Anchor is " + formatMetresUp(-failure.heightAboveDRing) + " below D-ring";
    case "ANCHOR_OUT_OF_REACH":
      return (
        "Rope " +
        formatMetresDown(failure.lanyardLength) +
        ", anchor at " +
        formatMetresUp(failure.anchorDistance)
      );
    case "FREE_FALL_TOO_LONG":
      return formatMetresUp(failure.freeFall) + ", limit " + formatMetresDown(failure.limit);
    case "BEYOND_EDGE":
      return formatMetresUp(failure.beyondBy) + " beyond the roof edge";
    case "CLEARANCE_SHORT":
      return formatFailure(failure);
    case "SWING_HAZARD":
      if (failure.reasons.indexOf("OBSTACLE") >= 0) {
        const label =
          failure.obstacle !== null && failure.obstacle.label !== undefined
            ? failure.obstacle.label
            : "obstacle";
        return capitalise(label) + " in the swing path";
      }
      return (
        "Drop " + formatMetresUp(failure.swingDrop) + ", limit " + formatMetresDown(failure.limit)
      );
  }
}

/** Titles of the sources pages, in order. */
export const SOURCES_PAGE_TITLES = [
  "What this is",
  "Body and rope",
  "Lifeline and margins",
  "Worked example",
  "Limits of this tool",
] as const;

/** One row on a sources page: a label and value on one line, where it comes from beneath. */
export interface SourcesRow {
  readonly label: string;
  readonly value: string;
  readonly source: string;
}

/** One sources page: a title, rows of values, and plain paragraphs. */
export interface SourcesPage {
  readonly title: string;
  readonly rows: readonly SourcesRow[];
  readonly paragraphs: readonly string[];
}

/** Minimal shape of the sources card this needs (see describeSources). */
interface SourcesCardLike {
  readonly disclaimer: string;
  readonly entries: readonly {
    readonly id: string;
    readonly label: string;
    readonly text: string;
    readonly source: string;
    readonly adjustable: boolean;
  }[];
  readonly worked: string;
  readonly assumptions: readonly string[];
}

const PAGE_IDS: readonly (readonly string[])[] = [
  [],
  ["dRingHeight", "lanyardLength", "freeFallRating", "decelerationDistance"],
  [
    "lifelineFreeFall",
    "lifelineDeceleration",
    "harnessStretch",
    "safetyMargin",
    "swingLimit",
    "deckHeight",
  ],
  [],
  [],
];

/**
 * Splits the sources card into short pages. Every word and number comes from
 * the card itself (values are taken from each entry's own text line).
 */
export function sourcesPages(card: SourcesCardLike): SourcesPage[] {
  const rowsFor = (ids: readonly string[]): SourcesRow[] =>
    ids
      .map((id) => card.entries.filter((e) => e.id === id)[0])
      .filter((e) => e !== undefined)
      .map((e) => ({
        label: e.label,
        // The value exactly as the card's own line shows it ("Safety margin: 0.61 m" -> "0.61 m").
        value: e.text.substring(e.text.indexOf(": ") + 2) + (e.adjustable ? " (adjustable)" : ""),
        source: e.source,
      }));
  const a = card.assumptions;
  return [
    {
      title: SOURCES_PAGE_TITLES[0],
      rows: [],
      paragraphs: [card.disclaimer].concat(a.slice(0, 2)),
    },
    { title: SOURCES_PAGE_TITLES[1], rows: rowsFor(PAGE_IDS[1]), paragraphs: [] },
    { title: SOURCES_PAGE_TITLES[2], rows: rowsFor(PAGE_IDS[2]), paragraphs: [] },
    { title: SOURCES_PAGE_TITLES[3], rows: [], paragraphs: [card.worked].concat(a.slice(2, 3)) },
    { title: SOURCES_PAGE_TITLES[4], rows: [], paragraphs: a.slice(3) },
  ];
}

// ---------------------------------------------------------------------------
// Presentation breakdowns for the section model: the segments that add up to
// the clearance needed, and the keyframes of the fall. They only regroup the
// settings and results the checks already used; no new physics.
// ---------------------------------------------------------------------------

/** One segment of the clearance stack, top (deck) to bottom. */
export interface ClearanceSegment {
  /** Machine key: "freeFall" | "deceleration" | "stretch" | "swing" | "margin". */
  readonly key: string;
  /** Short label for the model, for example "Rope". */
  readonly label: string;
  /** Full name for the sources card. */
  readonly name: string;
  /** Metres. */
  readonly metres: number;
}

/** Minimal shapes this needs (see Evaluation and Settings). */
interface BreakdownEvaluation {
  readonly freeFall: { readonly freeFall: number } | null;
  readonly clearance: {
    readonly required: number;
    readonly swingDrop: number;
    readonly feetDepthBelowDeck: number;
  } | null;
}
interface BreakdownSettings {
  readonly decelerationDistance: number;
  readonly lifelineFreeFall: number;
  readonly lifelineDeceleration: number;
  readonly harnessStretch: number;
  readonly safetyMargin: number;
}

/**
 * The segments that add up to the clearance needed below the deck, in the
 * order a fall uses them, or [] when no clearance was computed. Rope:
 * free fall, absorber, stretch, margin. Lifeline: pay-out, stopping, stretch,
 * swing drop (only when off to one side), margin. Their sum is
 * `evaluation.clearance.required`.
 */
export function clearanceBreakdown(
  evaluation: BreakdownEvaluation,
  settings: BreakdownSettings,
): ClearanceSegment[] {
  if (evaluation.clearance === null) {
    return [];
  }
  const lanyard = evaluation.freeFall !== null;
  const out: ClearanceSegment[] = lanyard
    ? [
        {
          key: "freeFall",
          label: "Rope",
          name: "Free fall on the 1.8 m rope (6 ft)",
          metres: evaluation.freeFall!.freeFall,
        },
        {
          key: "deceleration",
          label: "Absorber",
          name: "Shock absorber deceleration",
          metres: settings.decelerationDistance,
        },
      ]
    : [
        {
          key: "freeFall",
          label: "Pay-out",
          name: "Lifeline free fall before it locks",
          metres: settings.lifelineFreeFall,
        },
        {
          key: "deceleration",
          label: "Stopping",
          name: "Lifeline deceleration distance",
          metres: settings.lifelineDeceleration,
        },
      ];
  out.push({
    key: "stretch",
    label: "Stretch",
    name: "Harness stretch and D-ring shift",
    metres: settings.harnessStretch,
  });
  if (!lanyard && evaluation.clearance.swingDrop >= 0.005) {
    out.push({
      key: "swing",
      label: "Swing drop",
      name: "Swing drop from standing off to one side",
      metres: evaluation.clearance.swingDrop,
    });
  }
  out.push({
    key: "margin",
    label: "Margin",
    name: "Safety margin",
    metres: settings.safetyMargin,
  });
  return out;
}

/** "Rope 1.83" style value for a segment (two decimals, rounded up like other bad numbers). */
export function formatSegment(segment: ClearanceSegment): string {
  return segment.label + " " + roundUpTo(segment.metres, 2).toFixed(2);
}

/** One keyframe of the fall shown in the model: feet depth below the deck at a fraction of the clip. */
export interface FallKeyframe {
  /** "stepOff" | "taut" | "decelerated" | "rest". */
  readonly key: string;
  /** Fraction of the clip, 0..1 (a presentation choice, not a physics claim). */
  readonly at: number;
  /** Feet depth below the deck, metres (0 = standing on the deck). */
  readonly feetDepth: number;
  /** Out from the deck face as a fraction of the way to the rest position (0 at the edge). */
  readonly out: number;
}

/**
 * Keyframes for replaying the fall in the model: step off the edge, free fall
 * until the line goes taut, deceleration, then harness stretch to the rest
 * position the core computed (Evaluation.figure / clearance.feetDepthBelowDeck).
 * Empty when no clearance was computed.
 */
export function fallTimeline(
  evaluation: BreakdownEvaluation,
  settings: BreakdownSettings,
): FallKeyframe[] {
  const segs = clearanceBreakdown(evaluation, settings);
  if (segs.length === 0 || evaluation.clearance === null) {
    return [];
  }
  const sum = (keys: string[]): number =>
    segs.filter((s) => keys.indexOf(s.key) >= 0).reduce((a, s) => a + s.metres, 0);
  const taut = sum(["freeFall"]);
  const decelerated = sum(["freeFall", "deceleration", "swing"]);
  return [
    { key: "stepOff", at: 0, feetDepth: 0, out: 0 },
    { key: "taut", at: 0.42, feetDepth: taut, out: 0.85 },
    { key: "decelerated", at: 0.8, feetDepth: decelerated, out: 1 },
    { key: "rest", at: 1, feetDepth: evaluation.clearance.feetDepthBelowDeck, out: 1 },
  ];
}
