/**
 * Advice: what a failed check means for the wearer and what to do about it.
 *
 * Presentation helpers only. They call {@link evaluate} and {@link safeRadius}
 * and reword their results; no formula, constant or existing export changes.
 * Rounding follows the safe-direction rule in Messages.ts: anything bad is
 * rounded UP, anything reassuring (spare, a limit, a safe distance) DOWN.
 */
import { Failure, Setup } from "./Types";
import { Settings, resolveSettings } from "./Constants";
import { Vec2, normalise } from "./Geometry";
import { evaluate } from "./Evaluate";
import { safeRadius } from "./WorkZone";
import { edgeSignedDistance } from "./Guards";
import {
  ClearanceSegment,
  LOST_POSITION_DETAIL,
  SourcesPage,
  SourcesRow,
  formatMetresDown,
  formatMetresUp,
  formatSpare,
} from "./Messages";
import { ANCHOR_NAMES, PURPOSE_STATEMENT } from "./Names";
import { roundUpTo } from "./Units";

// ---------------------------------------------------------------------------
// Consequences: one plain sentence saying what would happen, with its number.
// ---------------------------------------------------------------------------

/**
 * The plain consequence of one failed check, for the card's second line. For
 * example "You would hit the floor: 0.81 m short", or "You stop inside the
 * 0.61 m safety margin: 0.09 m short" when the feet stay above the floor but
 * the margin is used up.
 */
export function formatConsequence(failure: Failure, settings: Partial<Settings> = {}): string {
  const s = resolveSettings(settings);
  switch (failure.code) {
    case "INVALID_INPUT":
      return failure.what === "WEARER_POSITION" ? LOST_POSITION_DETAIL : "Set-up data missing";
    case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
      return failure.heightAboveDRing > -0.005
        ? "A lifeline only catches you from overhead: this anchor is level with your D-ring"
        : "A lifeline only catches you from overhead: this anchor is " +
            formatMetresUp(-failure.heightAboveDRing) +
            " below your D-ring";
    case "ANCHOR_OUT_OF_REACH":
      return (
        "The " +
        formatMetresDown(failure.lanyardLength) +
        " rope cannot reach an anchor " +
        formatMetresUp(failure.anchorDistance) +
        " away"
      );
    case "FREE_FALL_TOO_LONG":
      return (
        "You fall " +
        formatMetresUp(failure.freeFall) +
        " before the rope tightens. It is rated for " +
        formatMetresDown(failure.limit)
      );
    case "BEYOND_EDGE":
      return "You are " + formatMetresUp(failure.beyondBy) + " past the roof edge";
    case "CLEARANCE_SHORT": {
      // Feet pass the floor when the shortfall is more than the margin (feet = required - margin).
      const feetThrough = failure.shortBy - s.safetyMargin;
      return feetThrough > 0.005
        ? "You would hit the floor: " + formatMetresUp(failure.shortBy) + " short"
        : "You stop inside the " +
            formatMetresDown(s.safetyMargin) +
            " safety margin: " +
            formatMetresUp(failure.shortBy) +
            " short";
    }
    case "SWING_HAZARD":
      if (failure.reasons.indexOf("OBSTACLE") >= 0) {
        const label =
          failure.obstacle !== null && failure.obstacle.label !== undefined
            ? failure.obstacle.label
            : "an obstacle";
        return "A fall here swings you into the " + label.replace(/^an? /, "");
      }
      return (
        "A fall here swings you down " +
        formatMetresUp(failure.swingDrop) +
        ". The limit is " +
        formatMetresDown(failure.limit)
      );
  }
}

// ---------------------------------------------------------------------------
// Fixes: computed by evaluating the other set-ups and the wearer's distance.
// ---------------------------------------------------------------------------

/** One set-up the wearer could switch to, with the names the interface shows. */
export interface SetupOption {
  /** For example "Overhead beam". */
  readonly anchorLabel: string;
  /** For example "Retractable lifeline". */
  readonly connectorLabel: string;
  readonly setup: Setup;
}

/** The set-up now in use and the ones the wearer could switch to (the current one may be among them). */
export interface FixOptions {
  readonly current: Setup;
  readonly alternatives: readonly SetupOption[];
}

/** A suggestion that passes every check, or NONE. */
export type FixSuggestion =
  | { readonly kind: "STAY_WITHIN"; readonly radius: number }
  | { readonly kind: "RETURN_TO_DECK"; readonly beyondBy: number }
  | {
      readonly kind: "SWITCH";
      readonly anchorLabel: string;
      readonly connectorLabel: string;
      /** Also stay within this distance of the new anchor (metres), or null when the wearer's spot already passes. */
      readonly stayWithin: number | null;
    }
  | { readonly kind: "NONE" };

/** Smallest safe distance worth suggesting, metres (closer than this is not a usable work area). */
export const MIN_SUGGESTED_RADIUS_M = 0.1;

function sameAnchor(a: Setup, b: Setup): boolean {
  return (
    a.anchor.height === b.anchor.height &&
    a.anchor.position.x === b.anchor.position.x &&
    a.anchor.position.y === b.anchor.position.y
  );
}

/** Number of choices that differ from the current set-up (anchor, rope). */
function changes(current: Setup, option: Setup): number {
  return (sameAnchor(current, option) ? 0 : 1) + (current.connector === option.connector ? 0 : 1);
}

/**
 * A point just inside the safe area of `setup`: a few centimetres from the
 * point under the anchor, towards the wearer, kept on the deck side of the edge.
 */
function nearAnchor(setup: Setup, wearer: Vec2): Vec2 {
  const a = setup.anchor.position;
  const dir = normalise({ x: wearer.x - a.x, y: wearer.y - a.y });
  const inward = normalise(setup.edge.inward);
  const d = dir !== null ? dir : inward !== null ? inward : { x: 0, y: 1 };
  let p = { x: a.x + d.x * 0.05, y: a.y + d.y * 0.05 };
  const signed = edgeSignedDistance(setup.edge, p);
  if (signed !== null && signed < 0 && inward !== null) {
    p = { x: p.x + inward.x * (-signed + 0.01), y: p.y + inward.y * (-signed + 0.01) };
  }
  return p;
}

/** The usable safe distance around the anchor of `setup`, or null when there is none worth suggesting. */
function usableRadius(setup: Setup, wearer: Vec2, s: Settings): number | null {
  const zone = safeRadius(setup, s);
  if (zone.empty || !(zone.radius >= MIN_SUGGESTED_RADIUS_M)) {
    return null;
  }
  return evaluate(setup, nearAnchor(setup, wearer), s).status === "clear" ? zone.radius : null;
}

/** True for failures that depend on where the wearer stands rather than on the set-up itself. */
function dependsOnPosition(failure: Failure): boolean {
  switch (failure.code) {
    case "SWING_HAZARD":
    case "BEYOND_EDGE":
      return true;
    case "CLEARANCE_SHORT":
      // A lifeline's swing drop can use up the spare away from the anchor.
      return failure.swingDrop >= 0.005;
    case "ANCHOR_OUT_OF_REACH":
      return failure.r > 0.005 && failure.maxReach > 0;
    default:
      return false;
  }
}

/**
 * Finds one change that passes every check, using {@link evaluate}:
 * 1. Past the edge: return to the deck.
 * 2. A failure that depends on position (swing into the column, a swing that
 *    uses up the spare, a rope that does not reach from here): stay within the
 *    safe distance of the current anchor, when that area exists.
 * 3. Otherwise the alternative set-up with the fewest changes that passes where
 *    the wearer stands; failing that, one that passes near its own anchor
 *    (with "stay within").
 * 4. Nothing passes: NONE.
 * Returns null when the current set-up already passes.
 */
export function suggestFix(
  options: FixOptions,
  wearerPosition: Vec2,
  settings: Partial<Settings> = {},
): FixSuggestion | null {
  const s = resolveSettings(settings);
  const now = evaluate(options.current, wearerPosition, s);
  if (now.status === "clear") {
    return null;
  }
  const first = now.failures[0];
  if (first.code === "INVALID_INPUT") {
    return { kind: "NONE" };
  }
  if (first.code === "BEYOND_EDGE") {
    return { kind: "RETURN_TO_DECK", beyondBy: first.beyondBy };
  }
  if (now.failures.every(dependsOnPosition)) {
    const radius = usableRadius(options.current, wearerPosition, s);
    if (radius !== null && Number.isFinite(radius)) {
      return { kind: "STAY_WITHIN", radius };
    }
  }
  const ranked = options.alternatives
    .map((o, i) => ({ o, i, n: changes(options.current, o.setup) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => a.n - b.n || a.i - b.i);
  for (const { o } of ranked) {
    if (evaluate(o.setup, wearerPosition, s).status === "clear") {
      return {
        kind: "SWITCH",
        anchorLabel: o.anchorLabel,
        connectorLabel: o.connectorLabel,
        stayWithin: null,
      };
    }
  }
  for (const { o } of ranked) {
    const radius = usableRadius(o.setup, wearerPosition, s);
    if (radius !== null) {
      return {
        kind: "SWITCH",
        anchorLabel: o.anchorLabel,
        connectorLabel: o.connectorLabel,
        stayWithin: Number.isFinite(radius) ? radius : null,
      };
    }
  }
  return { kind: "NONE" };
}

/** The card's fix line, for example "Try: Overhead beam + Retractable lifeline". */
export function formatFix(fix: FixSuggestion): string {
  switch (fix.kind) {
    case "STAY_WITHIN":
      return "Stay within " + formatMetresDown(fix.radius) + " of the anchor";
    case "RETURN_TO_DECK":
      // Direction-neutral: the wearer may have left by the front, a side or the back.
      return "Return to the roof";
    case "SWITCH":
      return (
        "Try: " +
        fix.anchorLabel +
        " + " +
        fix.connectorLabel +
        (fix.stayWithin !== null ? ", within " + formatMetresDown(fix.stayWithin) : "")
      );
    case "NONE":
      return "No safe set-up at this drop height";
  }
}

// ---------------------------------------------------------------------------
// Small labels for the status chip and the section model.
// ---------------------------------------------------------------------------

/** The status chip while inside the zone: "Clear: 0.41 m spare". */
export function formatClearChip(spare: number): string {
  return "Clear: " + formatSpare(spare);
}

/**
 * A compact chip for a warning that is on the card, for when the card steps
 * aside (looking over the edge): the card's title and the one number that
 * matters, for example "Clearance short by 0.81 m" or
 * "Free fall too long: 3.35 m". Codes without a number show the title alone.
 */
export function formatWarningChip(title: string, failure: Failure): string {
  switch (failure.code) {
    case "CLEARANCE_SHORT":
      return title + " by " + formatMetresUp(failure.shortBy);
    case "FREE_FALL_TOO_LONG":
      return title + ": " + formatMetresUp(failure.freeFall);
    case "BEYOND_EDGE":
      return title + ": " + formatMetresUp(failure.beyondBy);
    case "ANCHOR_OUT_OF_REACH":
      return title + ": " + formatMetresUp(failure.anchorDistance);
    case "SWING_HAZARD":
      if (failure.reasons.indexOf("OBSTACLE") >= 0 && failure.obstacle !== null) {
        const label = failure.obstacle.label !== undefined ? failure.obstacle.label : "obstacle";
        return title + ": " + formatMetresDown(failure.obstacle.reachedAtR) + " to the " + label;
      }
      return title + ": " + formatMetresUp(failure.swingDrop);
    case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
    case "INVALID_INPUT":
      return title;
  }
}

/** A stack label with its unit: "Rope 1.83 m" (rounded up like other bad numbers). */
export function formatSegmentMetres(segment: ClearanceSegment): string {
  return segment.label + " " + roundUpTo(segment.metres, 2).toFixed(2) + " m";
}

/** Distance of a point from the point under the anchor, for labels ("1.00 m from the anchor"). */
export function formatFromAnchor(metres: number): string {
  return formatMetresDown(metres) + " from the anchor";
}

// ---------------------------------------------------------------------------
// Reading pages for "How this is worked out": short pages that fit the card.
// ---------------------------------------------------------------------------

/** Minimal shape of the sources card this needs (see describeSources). */
interface ReadingCardLike {
  readonly disclaimer: string;
  readonly entries: readonly {
    readonly id: string;
    readonly label: string;
    readonly text: string;
    readonly source: string;
    readonly citation: string;
    readonly adjustable: boolean;
  }[];
  readonly worked: string;
  readonly workedTotalMetres: number;
  readonly assumptions: readonly string[];
}

/** Writes ASCII formulas with proper symbols: "sqrt(h^2 + r^2) - h" becomes "√(h² + r²) − h". */
export function prettyFormula(text: string): string {
  return text
    .replace(/sqrt\(/g, "√(")
    .replace(/\^2/g, "²")
    .replace(/(\)|[a-z0-9²]) - ([a-z0-9(√])/g, "$1 − $2");
}

/** The one line that ties the worked figure below the anchor to the depth below the deck. */
export function workedLink(workedTotalMetres: number, dRingHeight: number): string {
  return (
    "With the anchor at D-ring height, " +
    formatMetresDown(dRingHeight) +
    " above the roof: " +
    formatMetresUp(workedTotalMetres) +
    " − " +
    formatMetresDown(dRingHeight) +
    " = " +
    formatMetresUp(workedTotalMetres - dRingHeight) +
    " below the roof, what the " +
    ANCHOR_NAMES.POST.toLowerCase() +
    " needs."
  );
}

const READING_PAGES: readonly {
  readonly title: string;
  readonly ids: readonly string[];
  readonly text: (card: ReadingCardLike, s: Settings) => string[];
}[] = [
  {
    title: "What this is",
    ids: [],
    text: (c) => [PURPOSE_STATEMENT, c.disclaimer],
  },
  {
    title: "Rope and harness",
    ids: [
      "dRingHeight",
      "lanyardLength",
      "freeFallRating",
      "decelerationDistance",
      "harnessStretch",
    ],
    text: () => [],
  },
  {
    title: "Lifeline and margin",
    ids: ["lifelineFreeFall", "lifelineDeceleration", "safetyMargin", "deckHeight"],
    text: () => [],
  },
  {
    title: "Swing and obstacles",
    ids: ["swingLimit"],
    text: (c) => [prettyFormula(c.assumptions[2]), c.assumptions[3]],
  },
  {
    title: "Worked example",
    ids: [],
    text: (c, s) => [c.worked, workedLink(c.workedTotalMetres, s.dRingHeight)],
  },
  {
    title: "Method and limits",
    ids: [],
    text: (c) => c.assumptions.slice(0, 2).concat(c.assumptions.slice(4)),
  },
];

/**
 * Splits the sources card into six short reading pages: what the tool is, the
 * two lists of values (each with its short citation; the full source strings
 * stay on the card from describeSources), the swing rule, the worked example,
 * and the method and limits. Every row and sentence comes from the card itself; only the page titles, the
 * statement of what it checks, the symbol rewrite and the worked-example link line are
 * added here. A value is marked "(adjustable)" only when it is adjustable and
 * listed in `controlledIds`, the settings the Lens has a control for (by
 * default the drop height, set with Drop below).
 */
export function readingPages(
  card: ReadingCardLike,
  settings: Partial<Settings> = {},
  controlledIds: readonly string[] = ["deckHeight"],
): SourcesPage[] {
  const s = resolveSettings(settings);
  return READING_PAGES.map((p) => {
    const rows: SourcesRow[] = p.ids
      .map((id) => card.entries.filter((e) => e.id === id)[0])
      .filter((e) => e !== undefined)
      .map((e) => ({
        label: e.label,
        value:
          e.text.substring(e.text.indexOf(": ") + 2) +
          (e.adjustable && controlledIds.indexOf(e.id) >= 0 ? " (adjustable)" : ""),
        source: e.citation,
      }));
    return {
      title: p.title,
      rows,
      paragraphs: p.text(card, s).filter((t) => t !== undefined && t.length > 0),
    };
  });
}

/** "Page 2 of 4". */
export function formatPageLabel(index: number, count: number): string {
  return "Page " + (index + 1) + " of " + count;
}
