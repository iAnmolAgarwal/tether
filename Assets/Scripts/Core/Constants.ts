/**
 * Every allowance the model uses: a named constant in metres with a `source`
 * string, so the sources card can list them. Nothing in the formulas is a
 * magic number; the formulas read these values through {@link Settings}.
 *
 * Source strings follow docs/domain.md (source check of 26 Nov 2026).
 */
import { roundTo } from "./Units";

/** One documented allowance or assumption. */
export interface SourcedConstant {
  /** Stable machine id, also the key in {@link Settings}. */
  readonly id: keyof Settings;
  /** Short human label for the sources card. */
  readonly label: string;
  /** Default value in METRES. */
  readonly valueMetres: number;
  /** Where the value comes from. */
  readonly source: string;
  /** The reference alone, short enough for one line on a reading page. */
  readonly citation: string;
  /** True when the wearer may change it in the Lens UI (all values can be overridden in code). */
  readonly adjustable: boolean;
}

/** Default deck height above the lower level, metres. Adjustable. */
export const DECK_HEIGHT: SourcedConstant = {
  id: "deckHeight",
  label: "Drop below the roof",
  valueMetres: 3.0,
  source:
    "Demo scene choice. Measured by sight on the stand-in floor and adjustable by hand: check it by hand",
  citation: "Demo choice; check it by hand",
  adjustable: true,
};

/** Dorsal D-ring height above the deck, metres (5 ft). */
export const D_RING_HEIGHT: SourcedConstant = {
  id: "dRingHeight",
  label: "D-ring (harness back clip) height above the roof",
  valueMetres: 1.52,
  source: "OSHA Technical Manual Sec. V Ch. 4: often standardised as 5 ft for 6 ft workers",
  citation: "OSHA Technical Manual Sec. V Ch. 4",
  adjustable: false,
};

/** Shock-absorbing lanyard length, metres (6 ft). */
export const LANYARD_LENGTH: SourcedConstant = {
  id: "lanyardLength",
  label: "Rope length",
  valueMetres: 1.83,
  source: "Standard 6 ft shock-absorbing lanyard (equipment choice for the demo)",
  citation: "Standard 6 ft shock-absorbing lanyard",
  adjustable: false,
};

/** Maximum free fall the lanyard is rated for, metres (6 ft). */
export const FREE_FALL_RATING: SourcedConstant = {
  id: "freeFallRating",
  label: "Rope free-fall limit",
  valueMetres: 1.83,
  source: "OSHA 29 CFR 1926.502(d)(16)(iii): free fall no more than 6 ft (1.8 m)",
  citation: "OSHA 29 CFR 1926.502(d)(16)(iii)",
  adjustable: false,
};

/** Shock absorber deceleration distance, metres (3.5 ft). */
export const DECELERATION_DISTANCE: SourcedConstant = {
  id: "decelerationDistance",
  label: "Rope absorber distance",
  valueMetres: 1.07,
  source:
    "OSHA 29 CFR 1926.502(d)(16)(iv): at most 3.5 ft (1.07 m). ANSI/ASSP Z359.13 allows 48 in (1.22 m); the lanyard's label governs",
  citation: "OSHA 29 CFR 1926.502(d)(16)(iv); the label governs",
  adjustable: false,
};

/** Free fall before an overhead self-retracting lifeline locks, metres (2 ft). */
export const LIFELINE_FREE_FALL: SourcedConstant = {
  id: "lifelineFreeFall",
  label: "Lifeline pay-out before it locks",
  valueMetres: 0.61,
  source:
    "OSHA Technical Manual Sec. V Ch. 4 method (its self-retracting example): 2 ft; OSHA 1926.502(d)(12) refers to devices limiting free fall to 2 ft",
  citation: "OSHA Technical Manual Sec. V Ch. 4",
  adjustable: false,
};

/** Deceleration distance of the overhead self-retracting lifeline, metres (3.5 ft). */
export const LIFELINE_DECELERATION: SourcedConstant = {
  id: "lifelineDeceleration",
  label: "Lifeline stopping distance",
  valueMetres: 1.07,
  source:
    "OSHA Technical Manual Sec. V Ch. 4 method: 3.5 ft. ANSI/ASSP Z359.14-2021 max arrest distance 42 in (1.07 m) is NOT CONFIRMED against the standard (some sources say 32 in)",
  citation: "OSHA Technical Manual Sec. V Ch. 4; ANSI unconfirmed",
  adjustable: false,
};

/** Harness stretch and D-ring shift, metres (1 ft). */
export const HARNESS_STRETCH: SourcedConstant = {
  id: "harnessStretch",
  label: "Harness stretch and D-ring shift",
  valueMetres: 0.3,
  source: "OSHA Technical Manual Sec. V Ch. 4: often assumed to be 1 ft, but it can vary",
  citation: "OSHA Technical Manual Sec. V Ch. 4; it can vary",
  adjustable: false,
};

/** Safety margin below the lowest point of the fall, metres (2 ft). */
export const SAFETY_MARGIN: SourcedConstant = {
  id: "safetyMargin",
  label: "Safety margin",
  valueMetres: 0.61,
  source: "OSHA Technical Manual Sec. V Ch. 4: typically 2 ft. Some regulators use 3 ft",
  citation: "OSHA Technical Manual Sec. V Ch. 4; some use 3 ft",
  adjustable: false,
};

/** Swing-drop limit, metres. Adjustable. */
export const SWING_LIMIT: SourcedConstant = {
  id: "swingLimit",
  label: "Swing-drop limit",
  valueMetres: 1.2,
  source:
    "Nova Scotia WH&S Regulations s.21.17(2)(b)(ii) and Alberta OHS Code s.145(c)/s.147, for self-retracting devices. A local rule, not universal; reading it as the extra vertical drop is this tool's interpretation",
  citation: "Nova Scotia and Alberta rules; local, not universal",
  adjustable: true,
};

/** Every constant, in the order the sources card lists them. */
export const ALL_CONSTANTS: readonly SourcedConstant[] = [
  DECK_HEIGHT,
  D_RING_HEIGHT,
  LANYARD_LENGTH,
  FREE_FALL_RATING,
  DECELERATION_DISTANCE,
  LIFELINE_FREE_FALL,
  LIFELINE_DECELERATION,
  HARNESS_STRETCH,
  SAFETY_MARGIN,
  SWING_LIMIT,
];

/**
 * Numeric slack in metres for floating-point comparisons (1.83 + 1.52 - 1.52
 * is not exactly 1.83). Not an allowance: one hundred-millionth of a millimetre.
 */
export const NUMERIC_TOLERANCE_M = 1e-9;

/** Default number of boundary samples around a work zone (display choice, not an allowance). */
export const ZONE_DEFAULT_SAMPLES = 72;

/** Default cap on the drawn zone radius in metres (display choice, not an allowance). */
export const ZONE_DEFAULT_MAX_RADIUS_M = 6;

/**
 * The values the formulas actually use, all in METRES. Build one with
 * {@link resolveSettings}; override any field to change a default.
 */
export interface Settings {
  /** Deck height above the lower level. */
  readonly deckHeight: number;
  /** Largest acceptable swing drop. */
  readonly swingLimit: number;
  /** Dorsal D-ring height above the deck. */
  readonly dRingHeight: number;
  /** Lanyard length. */
  readonly lanyardLength: number;
  /** Maximum free fall the lanyard is rated for. */
  readonly freeFallRating: number;
  /** Lanyard shock absorber deceleration distance. */
  readonly decelerationDistance: number;
  /** Overhead lifeline free fall before it locks. */
  readonly lifelineFreeFall: number;
  /** Overhead lifeline deceleration distance. */
  readonly lifelineDeceleration: number;
  /** Harness stretch and D-ring shift. */
  readonly harnessStretch: number;
  /** Safety margin. */
  readonly safetyMargin: number;
}

/** Returns the default {@link Settings}, taken from the documented constants. */
export function defaultSettings(): Settings {
  return {
    deckHeight: DECK_HEIGHT.valueMetres,
    swingLimit: SWING_LIMIT.valueMetres,
    dRingHeight: D_RING_HEIGHT.valueMetres,
    lanyardLength: LANYARD_LENGTH.valueMetres,
    freeFallRating: FREE_FALL_RATING.valueMetres,
    decelerationDistance: DECELERATION_DISTANCE.valueMetres,
    lifelineFreeFall: LIFELINE_FREE_FALL.valueMetres,
    lifelineDeceleration: LIFELINE_DECELERATION.valueMetres,
    harnessStretch: HARNESS_STRETCH.valueMetres,
    safetyMargin: SAFETY_MARGIN.valueMetres,
  };
}

function pick(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) {
    return fallback;
  }
  return value < 0 ? 0 : value;
}

/**
 * Merges overrides onto the defaults. Non-finite overrides fall back to the
 * default and negative overrides are clamped to zero, so downstream maths never
 * sees NaN. All values in METRES. Idempotent: resolving resolved settings
 * returns the same values.
 */
export function resolveSettings(overrides: Partial<Settings> = {}): Settings {
  const d = defaultSettings();
  return {
    deckHeight: pick(overrides.deckHeight, d.deckHeight),
    swingLimit: pick(overrides.swingLimit, d.swingLimit),
    dRingHeight: pick(overrides.dRingHeight, d.dRingHeight),
    lanyardLength: pick(overrides.lanyardLength, d.lanyardLength),
    freeFallRating: pick(overrides.freeFallRating, d.freeFallRating),
    decelerationDistance: pick(overrides.decelerationDistance, d.decelerationDistance),
    lifelineFreeFall: pick(overrides.lifelineFreeFall, d.lifelineFreeFall),
    lifelineDeceleration: pick(overrides.lifelineDeceleration, d.lifelineDeceleration),
    harnessStretch: pick(overrides.harnessStretch, d.harnessStretch),
    safetyMargin: pick(overrides.safetyMargin, d.safetyMargin),
  };
}

/** One row of the sources card. */
export interface SourceEntry extends SourcedConstant {
  /** The value in use now, metres. */
  readonly currentMetres: number;
  /** One line for the card, for example "Safety margin: 0.61 m". */
  readonly text: string;
}

/** Everything the sources card shows. */
export interface SourcesCard {
  readonly disclaimer: string;
  readonly entries: readonly SourceEntry[];
  /** The 17.5 ft figure, labelled as the manual's method applied by this tool. */
  readonly worked: string;
  /** Total below the anchor for that case with the current settings, metres. */
  readonly workedTotalMetres: number;
  readonly assumptions: readonly string[];
}

/** Disclaimer shown first on the sources card. */
export const DISCLAIMER =
  "Planning aid for a demo. Not a certified safety device; it does not replace a competent person's assessment.";

/** Stated assumptions and limits, in card order. */
export const ASSUMPTIONS: readonly string[] = [
  "Two ropes only: the 1.8 m rope (a 6 ft shock-absorbing lanyard) and the retractable lifeline (overhead, self-retracting).",
  "Clearance follows the OSHA Technical Manual method for both ropes. Your equipment's label and manual override these values.",
  "Swing drop for the lifeline is sqrt(h^2 + r^2) - h (h: anchor height above the D-ring; r: your distance from the point under the anchor), as tabulated in a 3M/Capital Safety manual. The 1.8 m rope adds no drop below its straight-down fall.",
  "Obstacle rule (this tool's own conservative assumption, no published source): any obstacle within r of the point under the anchor, on either side, is a strike. Obstacles are treated as lying in the swing plane at fall height, the wearer as a point, and an undamped swing as carrying through to the far side.",
  "Ignores worker weight, anchor strength, rescue, suspension, and the size of the worker and obstacles.",
  "The drop below the roof is measured by sight and can be wrong. Check it by hand.",
];

/**
 * Lists constants, assumptions and the worked figure for the sources card,
 * using the given settings for the current values (metres).
 */
export function describeSources(settings: Partial<Settings> = {}): SourcesCard {
  const s = resolveSettings(settings);
  const entries = ALL_CONSTANTS.map((c): SourceEntry => ({
    ...c,
    currentMetres: s[c.id],
    text: c.label + ": " + roundTo(s[c.id], 2).toFixed(2) + " m",
  }));
  const workedTotalMetres =
    s.lanyardLength + s.decelerationDistance + s.harnessStretch + s.dRingHeight + s.safetyMargin;
  return {
    disclaimer: DISCLAIMER,
    entries,
    worked:
      "17.5 ft (5.33 m) below the anchor: the OSHA Technical Manual method applied by this tool to the 1.8 m rope (6 ft) with the anchor at D-ring height (rope 6 + absorber 3.5 + stretch 1 + D-ring 5 + margin 2 ft).",
    workedTotalMetres,
    assumptions: ASSUMPTIONS,
  };
}
