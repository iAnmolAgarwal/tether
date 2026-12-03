import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_CONSTANTS,
  DEMO_COLUMN_CENTRE,
  FailureCode,
  MessageCode,
  CARD_TITLES,
  severityOf,
  formatFloorResult,
  Setup,
  SwingFailure,
  computeFreeFall,
  computeWorkZone,
  createDemoSetup,
  createPositionChecker,
  defaultSettings,
  describeSources,
  evaluate,
  feetToMetres,
  formatClear,
  formatFailure,
  formatShortBy,
  lanyardRadiusForDrop,
  lanyardSwingDrop,
  lifelineSwingDrop,
  resolveSettings,
  safeRadius,
  vec2,
} from "../Assets/Scripts/Core";
import { close, codes } from "./helpers";

const WORK_SPOT = vec2(0, 0);
const BEAM_H = 3.5 - 1.52; // 1.98 m above the D-ring
const LIFELINE_BASE = 0.61 + 1.07 + 0.3 + 0.61; // 2.59 m below the deck at r = 0
const SPARE_UNDER_BEAM = 3.0 - LIFELINE_BASE; // 0.41 m
const NO_COLUMN_RADIUS = Math.sqrt((BEAM_H + SPARE_UNDER_BEAM) ** 2 - BEAM_H ** 2); // 1.34 m
const ALL_NUMBERS_FINITE = (value: unknown): boolean => {
  if (typeof value === "number") return Number.isFinite(value);
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "boolean"
  )
    return true;
  if (Array.isArray(value)) return value.every(ALL_NUMBERS_FINITE);
  if (typeof value === "object")
    return Object.values(value as Record<string, unknown>).every(ALL_NUMBERS_FINITE);
  return true;
};
/** A lanyard anchor 0.98 m above the D-ring: free fall 0.85 m, clear on the 3.0 m deck. */
const LANYARD_HIGH: Setup = {
  ...createDemoSetup("LANYARD", "POST", false),
  anchor: { position: WORK_SPOT, height: 2.5 },
};

// ---------------------------------------------------------------- demo beats

test("OSHA Technical Manual method: anchor at D-ring height, 6 ft lanyard needs 17.5 ft below the anchor", () => {
  const s = defaultSettings();
  const setup = createDemoSetup("LANYARD", "POST", false);
  const r = evaluate(setup, WORK_SPOT);
  assert.ok(r.clearance);
  const belowAnchor = r.clearance.required + setup.anchor.height;
  close(belowAnchor, 5.33, 1e-9);
  close(belowAnchor, feetToMetres(17.5), 0.01);
  close(r.clearance.required, 3.81, 1e-9);
  close(
    s.lanyardLength + s.decelerationDistance + s.harnessStretch + s.dRingHeight + s.safetyMargin,
    5.33,
    1e-9,
  );
});

test("done criterion 1: foot-level anchor, lanyard: free fall 3.35 m against 1.83 m, evaluation stops", () => {
  const r = evaluate(createDemoSetup("LANYARD", "FOOT"), WORK_SPOT);
  assert.equal(r.status, "warning");
  assert.deepEqual(codes(r), ["FREE_FALL_TOO_LONG"]);
  const f = r.failures[0];
  assert.ok(f.code === "FREE_FALL_TOO_LONG");
  close(f.freeFall, 3.35);
  close(f.limit, 1.83);
  assert.equal(r.clearance, null);
  assert.equal(r.swing, null);
  assert.equal(r.figure, null);
  assert.equal(r.spare, null);
  assert.equal(r.headline, "Free fall 3.35 m, limit 1.83 m");
  assert.equal(r.title, "Free fall too long");
  assert.equal(r.primary, "FREE_FALL_TOO_LONG");
});

test("done criterion 2: post anchor, lanyard: free fall exactly at 1.83 passes, short by 0.81 m, feet 0.20 m below the floor", () => {
  const r = evaluate(createDemoSetup("LANYARD", "POST"), WORK_SPOT);
  assert.deepEqual(codes(r), ["CLEARANCE_SHORT"]);
  assert.ok(r.freeFall && r.clearance && r.figure);
  close(r.freeFall.freeFall, 1.83);
  assert.ok(r.freeFall.passes, "free fall at the rating passes despite floating point");
  close(r.clearance.required, 3.81);
  close(r.clearance.shortBy, 0.81);
  close(r.spare ?? NaN, -0.81);
  close(r.figure.feetDepthBelowDeck, 3.2);
  close(r.figure.feetBelowFloorBy, 0.2);
  assert.deepEqual(r.lines, ["Short by 0.81 m"]);
  assert.equal(r.title, "Clearance short");
});

test("done criterion 3a: overhead lifeline under the beam: OSHA method gives 2.59 m needed, 0.41 m spare", () => {
  const r = evaluate(createDemoSetup("LIFELINE", "BEAM"), WORK_SPOT);
  assert.equal(r.status, "clear");
  assert.deepEqual(r.failures, []);
  assert.ok(r.clearance && r.figure);
  close(r.clearance.required, 2.59);
  close(r.clearance.spare, 0.41);
  close(r.figure.feetDepthBelowDeck, 1.98);
  assert.equal(r.figure.feetBelowFloorBy, 0);
  assert.deepEqual(r.lines, ["Clear, 0.41 m spare"]);
  assert.equal(r.title, "Clear");
  assert.equal(r.primary, "CLEAR");
  assert.equal(r.freeFall, null);
  assert.equal(r.hazardObstacle, null);
});

test("done criterion 3b: column near face at 1.00 m: swing hazard on both sides, arrow target given", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  for (const side of [1, -1]) {
    assert.equal(
      evaluate(setup, vec2(side * 0.99, 0)).status,
      "clear",
      "side " + side + " at 0.99 m",
    );
    const hazard = evaluate(setup, vec2(side * 1.0, 0));
    assert.deepEqual(codes(hazard), ["SWING_HAZARD"], "side " + side + " at 1.00 m");
    const f = hazard.failures[0] as SwingFailure;
    assert.deepEqual(f.reasons, ["OBSTACLE"]);
    close(f.obstacle?.reachedAtR ?? NaN, 1.0);
    assert.equal(hazard.headline, "Swing hazard: column");
    assert.equal(hazard.title, "Swing hazard");
    assert.ok(hazard.hazardObstacle);
    close(hazard.hazardObstacle.position.x, DEMO_COLUMN_CENTRE);
    close(hazard.hazardObstacle.position.x, 1.15);
    close(hazard.hazardObstacle.position.y, 0);
    // the figure is still placed: clearance is fine at r = 1.0
    assert.ok(hazard.figure && hazard.clearance?.passes);
  }
  // the obstacle rule binds before the clearance limit at 1.34 m
  assert.ok(1.0 < NO_COLUMN_RADIUS);
});

test("done criterion 3c: a point-like column (radius 0) at 1.5 m ends the zone at exactly 1.5 m in any direction", () => {
  const setup: Setup = {
    ...createDemoSetup("LIFELINE", "BEAM"),
    obstacles: [{ position: vec2(1.5, 0), radius: 0, label: "column" }],
  };
  const settings = { deckHeight: 6 }; // so clearance does not bind first
  assert.equal(evaluate(setup, vec2(1.5 - 1e-6, 0), settings).status, "clear");
  assert.equal(evaluate(setup, vec2(1.5 + 1e-6, 0), settings).status, "warning");
  assert.equal(evaluate(setup, vec2(-1.5 - 1e-6, 0), settings).status, "warning");
  assert.equal(evaluate(setup, vec2(-1.5 + 1e-6, 0), settings).status, "clear");
  assert.equal(evaluate(setup, vec2(0, 1.6), settings).status, "warning");
});

test("done criterion 4: deck 3.0 to 2.5 m drops spare by 0.50 m, and the lifeline is then short by 0.09 m", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const base = evaluate(setup, WORK_SPOT);
  const low = evaluate(setup, WORK_SPOT, { deckHeight: 2.5 });
  close(base.spare ?? NaN, 0.41);
  close(low.spare ?? NaN, -0.09);
  close((base.spare ?? NaN) - (low.spare ?? NaN), 0.5);
  assert.deepEqual(codes(low), ["CLEARANCE_SHORT"]);
  assert.deepEqual(low.lines, ["Short by 0.09 m"]);
  assert.equal(computeWorkZone(setup, { deckHeight: 2.5 }).empty, true);
});

test("done criterion 5: sources card has the worked 17.5 ft figure labelled as the method, not the manual's example", () => {
  const card = describeSources();
  close(card.workedTotalMetres, 5.33);
  assert.match(card.worked, /17\.5 ft/);
  assert.match(card.worked, /method applied/);
  assert.ok(card.disclaimer.includes("Not a certified"));
  for (const e of card.entries) {
    assert.ok(e.source.length > 0 && e.label.length > 0, e.id);
    assert.equal(e.currentMetres, e.valueMetres);
    assert.ok(!/manual's (own )?example|example from the/i.test(e.source), e.id);
  }
  const all = [card.worked, ...card.assumptions, ...card.entries.map((e) => e.source)].join(" ");
  assert.ok(!/manual's example/i.test(all));
  assert.ok(
    card.assumptions.some((a) => /own conservative assumption/.test(a) && /swing plane/.test(a)),
  );
  const swing = card.entries.find((e) => e.id === "swingLimit");
  assert.ok(
    swing &&
      /Nova Scotia/.test(swing.source) &&
      /Alberta/.test(swing.source) &&
      /21\.17\(2\)\(b\)\(ii\)/.test(swing.source),
  );
  const lifeDec = card.entries.find((e) => e.id === "lifelineDeceleration");
  assert.ok(lifeDec && /NOT CONFIRMED/.test(lifeDec.source));
  assert.equal(card.entries.find((e) => e.id === "safetyMargin")?.text, "Safety margin: 0.61 m");
  // overrides flow through
  close(describeSources({ deckHeight: 2.5 }).entries[0].currentMetres, 2.5);
});

// ---------------------------------------------------------------- review note 1: lanyard anchor out of reach

test("note 1: lanyard on the beam (1.98 m above the D-ring > 1.83 m) is ANCHOR_OUT_OF_REACH with no figures", () => {
  const r = evaluate(createDemoSetup("LANYARD", "BEAM"), WORK_SPOT);
  assert.deepEqual(codes(r), ["ANCHOR_OUT_OF_REACH"]);
  assert.equal(r.status, "warning");
  assert.equal(r.freeFall, null, "no free fall figure treated as zero-and-clear");
  assert.equal(r.clearance, null);
  assert.equal(r.swing, null);
  assert.equal(r.figure, null);
  assert.equal(r.spare, null);
  const f = r.failures[0];
  assert.ok(f.code === "ANCHOR_OUT_OF_REACH");
  close(f.heightAboveDRing, 1.98);
  close(f.lanyardLength, 1.83);
  assert.equal(f.maxReach, 0);
  assert.equal(r.headline, "Anchor out of reach");
  assert.equal(r.title, "Anchor out of reach");
  const zone = computeWorkZone(createDemoSetup("LANYARD", "BEAM"));
  assert.equal(zone.empty, true);
  assert.equal(zone.limitedBy, "ANCHOR_OUT_OF_REACH");
  assert.equal(createPositionChecker(createDemoSetup("LANYARD", "BEAM"))(vec2(0, 0.5)), false);
});

// ---------------------------------------------------------------- review note 2: lanyard reach bounds r

test("note 2: lanyard offset is bounded by sqrt(L^2 - h^2); beyond it is out of reach and outside the zone", () => {
  const h = 2.5 - 1.52;
  const reach = Math.sqrt(1.83 * 1.83 - h * h);
  close(reach, 1.5455, 1e-4);
  const safe = safeRadius(LANYARD_HIGH);
  assert.equal(safe.limitedBy, "ANCHOR_OUT_OF_REACH");
  assert.equal(safe.closed, true);
  close(safe.radius, reach, 1e-12);
  const inside = evaluate(LANYARD_HIGH, vec2(reach - 1e-6, 0));
  assert.equal(inside.status, "clear");
  close(inside.spare ?? NaN, 3.0 - (0.85 + 1.07 + 0.3 + 0.61));
  const outside = evaluate(LANYARD_HIGH, vec2(reach + 1e-6, 0));
  assert.deepEqual(codes(outside), ["ANCHOR_OUT_OF_REACH"]);
  assert.equal(outside.clearance, null);
  assert.equal(outside.figure, null);
  const f = outside.failures[0];
  assert.ok(f.code === "ANCHOR_OUT_OF_REACH");
  close(f.maxReach, reach, 1e-12);
  const check = createPositionChecker(LANYARD_HIGH);
  assert.equal(check(vec2(reach - 1e-6, 0)), true);
  assert.equal(check(vec2(reach + 1e-6, 0)), false);
  close(computeWorkZone(LANYARD_HIGH).radius, reach, 1e-12);
  // anchor at D-ring height: the reach is the full lanyard length
  close(
    safeRadius(createDemoSetup("LANYARD", "POST", false), { deckHeight: 10, swingLimit: 10 })
      .radius,
    1.83,
    1e-12,
  );
});

// ---------------------------------------------------------------- review note 3: lifeline below the D-ring

test("note 3: lifeline on an anchor at or below the D-ring is refused, never a swing drop or clearance number", () => {
  for (const which of ["FOOT", "POST"] as const) {
    const setup = createDemoSetup("LIFELINE", which);
    for (const w of [WORK_SPOT, vec2(0.5, 0.2), vec2(2, 1)]) {
      const r = evaluate(setup, w);
      assert.deepEqual(codes(r), ["LIFELINE_NEEDS_OVERHEAD_ANCHOR"], which);
      assert.equal(r.clearance, null);
      assert.equal(r.swing, null);
      assert.equal(r.figure, null);
      assert.equal(r.spare, null);
      assert.equal(r.headline, "Lifeline needs an overhead anchor");
      assert.equal(r.title, "Needs an overhead anchor");
    }
    const zone = computeWorkZone(setup);
    assert.equal(zone.empty, true);
    assert.equal(zone.limitedBy, "LIFELINE_NEEDS_OVERHEAD_ANCHOR");
  }
  // negative anchor heights too
  const below: Setup = {
    ...createDemoSetup("LIFELINE", "BEAM"),
    anchor: { position: WORK_SPOT, height: -2 },
  };
  assert.deepEqual(codes(evaluate(below, vec2(2, 0))), ["LIFELINE_NEEDS_OVERHEAD_ANCHOR"]);
});

// ---------------------------------------------------------------- review note 4 / decision b: one code per cause

test("note 4: a lifeline swing drop that uses up the spare is CLEARANCE_SHORT only, with the swing drop in its numbers", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM", false);
  const safe = safeRadius(setup);
  close(safe.radius, NO_COLUMN_RADIUS, 1e-12);
  close(safe.radius, 1.3385, 1e-4);
  assert.equal(safe.limitedBy, "CLEARANCE_SHORT");
  close(lifelineSwingDrop(BEAM_H, NO_COLUMN_RADIUS), 0.41, 1e-12);
  assert.equal(evaluate(setup, vec2(NO_COLUMN_RADIUS - 1e-6, 0)).status, "clear");
  const out = evaluate(setup, vec2(1.5, 0));
  assert.deepEqual(codes(out), ["CLEARANCE_SHORT"], "no duplicate SWING_HAZARD for the same cause");
  const f = out.failures[0];
  assert.ok(f.code === "CLEARANCE_SHORT");
  const drop = Math.sqrt(BEAM_H ** 2 + 1.5 ** 2) - BEAM_H;
  close(f.swingDrop, drop, 1e-12);
  close(f.required, LIFELINE_BASE + drop, 1e-12);
  close(f.shortBy, LIFELINE_BASE + drop - 3.0, 1e-12);
  assert.equal(out.headline, "Short by 0.10 m, swing 0.51 m");
  assert.ok(
    out.swing && !out.swing.hazard,
    "the swing check itself passes: 0.50 m is under the 1.2 m limit",
  );
  // the feet go down by the swing drop
  close(out.figure?.feetDepthBelowDeck ?? NaN, LIFELINE_BASE - 0.61 + drop, 1e-12);
  // with the swing limit also exceeded, both causes are reported, once each
  const far = evaluate(setup, vec2(2.6, 0));
  assert.deepEqual(codes(far), ["CLEARANCE_SHORT", "SWING_HAZARD"]);
  assert.deepEqual((far.failures[1] as SwingFailure).reasons, ["LIMIT"]);
});

test("lifeline swing limit 1.2 m binds on a tall deck, just inside and outside", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM", false);
  const settings = { deckHeight: 6 };
  const rLimit = Math.sqrt((BEAM_H + 1.2) ** 2 - BEAM_H ** 2);
  const safe = safeRadius(setup, settings);
  assert.equal(safe.limitedBy, "SWING_LIMIT");
  close(safe.radius, rLimit, 1e-9);
  assert.equal(evaluate(setup, vec2(rLimit - 1e-6, 0), settings).status, "clear");
  const outside = evaluate(setup, vec2(rLimit + 1e-6, 0), settings);
  assert.deepEqual(codes(outside), ["SWING_HAZARD"]);
  assert.deepEqual((outside.failures[0] as SwingFailure).reasons, ["LIMIT"]);
  assert.equal(outside.headline, "Swing drop 1.21 m, limit 1.20 m");
});

// ---------------------------------------------------------------- review note 5 / decision f: messages

test("note 5: two decimals, shortfall and bad values rounded up, spare rounded down", () => {
  assert.equal(formatShortBy(0.81), "Short by 0.81 m");
  assert.equal(formatShortBy(0.8100000000000001), "Short by 0.81 m");
  assert.equal(formatShortBy(0.8101), "Short by 0.82 m", "never understates a shortfall");
  assert.equal(formatShortBy(0.001), "Short by 0.01 m", "a tiny shortfall never shows as 0.00");
  assert.equal(formatClear(1.02), "Clear, 1.02 m spare");
  assert.equal(formatClear(1.0199999999999998), "Clear, 1.02 m spare");
  assert.equal(formatClear(0.4199), "Clear, 0.41 m spare", "never overstates spare");
  assert.equal(formatClear(0.004), "Clear, 0.00 m spare");
  assert.equal(
    formatFailure({ code: "FREE_FALL_TOO_LONG", freeFall: 1.83 + 1.52, limit: 1.83 }),
    "Free fall 3.35 m, limit 1.83 m",
  );
  assert.equal(
    formatFailure({ code: "FREE_FALL_TOO_LONG", freeFall: 3.341, limit: 1.83 }),
    "Free fall 3.35 m, limit 1.83 m",
  );
});

test("decision f: every code has a card line under 40 characters and a card title", () => {
  const lines: Record<FailureCode, string> = {
    INVALID_INPUT: formatFailure({ code: "INVALID_INPUT", what: "WEARER_POSITION" }),
    LIFELINE_NEEDS_OVERHEAD_ANCHOR: formatFailure({
      code: "LIFELINE_NEEDS_OVERHEAD_ANCHOR",
      heightAboveDRing: -1.52,
    }),
    ANCHOR_OUT_OF_REACH: formatFailure({
      code: "ANCHOR_OUT_OF_REACH",
      heightAboveDRing: 1.98,
      r: 0,
      anchorDistance: 1.98,
      lanyardLength: 1.83,
      maxReach: 0,
    }),
    FREE_FALL_TOO_LONG: formatFailure({ code: "FREE_FALL_TOO_LONG", freeFall: 3.35, limit: 1.83 }),
    BEYOND_EDGE: formatFailure({ code: "BEYOND_EDGE", beyondBy: 0.2 }),
    CLEARANCE_SHORT: formatFailure({
      code: "CLEARANCE_SHORT",
      required: 3.81,
      deckHeight: 3,
      shortBy: 0.81,
      swingDrop: 1.29,
    }),
    SWING_HAZARD: formatFailure({
      code: "SWING_HAZARD",
      swingDrop: 0.5,
      limit: 1.2,
      r: 1,
      reasons: ["OBSTACLE"],
      obstacle: null,
    }),
  };
  assert.equal(lines.ANCHOR_OUT_OF_REACH, "Anchor out of reach");
  assert.equal(lines.LIFELINE_NEEDS_OVERHEAD_ANCHOR, "Lifeline needs an overhead anchor");
  assert.equal(lines.CLEARANCE_SHORT, "Short by 0.81 m, swing 1.29 m");
  assert.equal(lines.SWING_HAZARD, "Swing hazard: obstacle");
  for (const [code, line] of Object.entries(lines)) {
    assert.ok(line.length > 0 && line.length <= 40, code + ": " + line);
  }
  const expected: Record<MessageCode, string> = {
    CLEAR: "Clear",
    FREE_FALL_TOO_LONG: "Free fall too long",
    CLEARANCE_SHORT: "Clearance short",
    SWING_HAZARD: "Swing hazard",
    ANCHOR_OUT_OF_REACH: "Anchor out of reach",
    LIFELINE_NEEDS_OVERHEAD_ANCHOR: "Needs an overhead anchor",
    BEYOND_EDGE: "Past the edge",
    INVALID_INPUT: "Cannot check",
  };
  assert.deepEqual({ ...CARD_TITLES }, expected);
  // One tone per severity: only the passing result and the open edge differ from a warning.
  assert.equal(severityOf("CLEAR"), "clear");
  assert.equal(severityOf("BEYOND_EDGE"), "alert");
  for (const code of Object.keys(lines) as FailureCode[]) {
    assert.equal(severityOf(code), code === "BEYOND_EDGE" ? "alert" : "warning");
  }
});

// ---------------------------------------------------------------- review note 6: obstacle assumptions documented

test("note 6: the obstacle rule's assumptions are stated in the code and on the sources card", async () => {
  // The source file is read only to check the comment exists; the core itself never uses Node APIs.
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("Assets/Scripts/Core/SwingModel.ts", "utf8"); // npm test runs from the repo root
  assert.match(src, /swing plane at fall height/);
  assert.match(src, /wearer is a point/);
  assert.match(src, /undamped and carries through to the far side/);
  assert.ok(
    describeSources().assumptions.some(
      (a) => /swing plane/.test(a) && /point/.test(a) && /far side/.test(a),
    ),
  );
});

// ---------------------------------------------------------------- decision a: stops

test("decision a: a failing free fall stops evaluation even beside the column", () => {
  const setup = createDemoSetup("LANYARD", "FOOT");
  for (const w of [vec2(0.5, 0), vec2(1.05, 0), vec2(3, 2)]) {
    const r = evaluate(setup, w);
    assert.deepEqual(codes(r), ["FREE_FALL_TOO_LONG"]);
    assert.equal(r.clearance, null);
    assert.equal(r.swing, null);
    assert.equal(r.figure, null);
    assert.equal(r.hazardObstacle, null);
  }
  assert.equal(computeWorkZone(setup).limitedBy, "FREE_FALL_TOO_LONG");
});

// ---------------------------------------------------------------- decision d: lanyard below the D-ring

test("decision d: lanyard below the D-ring that passes free fall still gets L - sqrt(L^2 - r^2) and the reach bound", () => {
  // Only reachable with a higher free-fall rating (for example a 12 ft class lanyard).
  const settings = { freeFallRating: 3.66, deckHeight: 10 };
  const setup: Setup = {
    ...createDemoSetup("LANYARD", "POST", false),
    anchor: { position: WORK_SPOT, height: 1.0 },
  };
  const at1 = evaluate(setup, vec2(1, 0), settings);
  assert.equal(at1.status, "clear");
  close(at1.freeFall?.freeFall ?? NaN, 1.83 + 0.52);
  close(at1.swing?.drop ?? NaN, 1.83 - Math.sqrt(1.83 ** 2 - 1), 1e-12);
  assert.ok((at1.swing?.drop ?? 0) > 0.29, "not silently zero");
  // swing limit binds at sqrt(1.2 * (2L - 1.2)) = 1.718 m, before reach at sqrt(L^2 - 0.52^2) = 1.754 m
  const limitR = lanyardRadiusForDrop(1.83, 1.2);
  close(limitR, 1.7181, 1e-4);
  const safe = safeRadius(setup, settings);
  assert.equal(safe.limitedBy, "SWING_LIMIT");
  close(safe.radius, limitR, 1e-12);
  assert.deepEqual(codes(evaluate(setup, vec2(1.75, 0), settings)), ["SWING_HAZARD"]);
  assert.deepEqual(codes(evaluate(setup, vec2(1.76, 0), settings)), ["ANCHOR_OUT_OF_REACH"]);
  // with the default rating the same anchor fails free fall (2.35 > 1.83)
  assert.deepEqual(codes(evaluate(setup, vec2(1, 0))), ["FREE_FALL_TOO_LONG"]);
});

test("lanyard swing limit binds at D-ring height on a tall deck, just inside and outside", () => {
  const setup = createDemoSetup("LANYARD", "POST", false);
  const settings = { deckHeight: 10 };
  const rLimit = lanyardRadiusForDrop(1.83, 1.2);
  close(lanyardSwingDrop(1.83, rLimit), 1.2, 1e-9);
  assert.equal(safeRadius(setup, settings).limitedBy, "SWING_LIMIT");
  assert.equal(evaluate(setup, vec2(rLimit - 1e-6, 0), settings).status, "clear");
  const out = evaluate(setup, vec2(rLimit + 1e-6, 0), settings);
  assert.deepEqual(codes(out), ["SWING_HAZARD"]);
  assert.deepEqual((out.failures[0] as SwingFailure).reasons, ["LIMIT"]);
  // the lanyard clearance has no swing term
  close(out.clearance?.required ?? NaN, 3.81);
});

test("lanyard swing drop is the same formula for any anchor height within reach", () => {
  const expected = 1.83 - Math.sqrt(1.83 * 1.83 - 1);
  close(evaluate(LANYARD_HIGH, vec2(1, 0)).swing?.drop ?? NaN, expected, 1e-12);
  close(
    evaluate(createDemoSetup("LANYARD", "POST", false), vec2(1, 0)).swing?.drop ?? NaN,
    expected,
    1e-12,
  );
});

// ---------------------------------------------------------------- decision e: the deck edge

test("decision e: positions past the edge are outside in evaluate, the checker and the drawn zone", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const past = evaluate(setup, vec2(0.3, -0.05));
  assert.deepEqual(codes(past), ["BEYOND_EDGE"]);
  assert.equal(past.headline, "Past the roof edge");
  assert.equal(past.figure, null);
  const check = createPositionChecker(setup);
  assert.equal(check(vec2(0.3, -0.05)), false);
  assert.equal(check(vec2(0.3, 0)), true, "the edge line itself is on the deck");
  assert.equal(check(vec2(0.3, 0.05)), true);
  const zone = computeWorkZone(setup, {}, { samples: 72 });
  assert.equal(zone.empty, false);
  assert.equal(zone.limitedBy, "OBSTACLE");
  close(zone.radius, 1.0);
  assert.deepEqual(zone.polyline[0], zone.polyline[zone.polyline.length - 1]);
  for (const s of zone.samples) {
    assert.ok(s.point.y >= -1e-9, "no boundary point is off the deck");
    assert.ok(Math.hypot(s.point.x, s.point.y) <= 1.0 + 1e-9);
  }
  // a half disc: 37 arc points from angle 0 to pi, closed along the edge
  assert.equal(zone.samples.length, 37);
  close(zone.radiusAt(Math.PI / 2), 1.0);
  close(zone.radiusAt(0), 1.0);
  close(zone.radiusAt(-Math.PI / 2), 0);
  // an anchor set back from the edge: the line cuts across the disc at the edge
  const back: Setup = { ...setup, obstacles: [], anchor: { position: vec2(0, 0.5), height: 3.5 } };
  const z2 = computeWorkZone(back);
  assert.ok(z2.samples.some((s) => s.limitedBy === "EDGE"));
  assert.ok(z2.samples.every((s) => s.point.y >= -1e-9));
  close(z2.radiusAt(-Math.PI / 2), 0.5);
  // an anchor out over the drop: the zone is the part of the disc on the deck
  const out: Setup = { ...back, anchor: { position: vec2(0, -0.5), height: 3.5 } };
  const z3 = computeWorkZone(out);
  assert.equal(z3.empty, false);
  assert.ok(z3.samples.every((s) => s.point.y >= -1e-9));
  assert.equal(
    createPositionChecker(out)(vec2(0, 0.2)),
    evaluate(out, vec2(0, 0.2)).status === "clear",
  );
});

// ---------------------------------------------------------------- zone and checker

test("work zone respects maxRadius when nothing bounds it", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM", false);
  const zone = computeWorkZone(
    setup,
    { deckHeight: 50, swingLimit: 99 },
    { maxRadius: 2, samples: 16 },
  );
  assert.equal(zone.empty, false);
  close(zone.radius, 2);
  assert.ok(zone.samples.some((s) => s.limitedBy === "MAX_RADIUS"));
});

test("per-position checker agrees with evaluate across a grid, including past the edge", () => {
  const setups = [
    createDemoSetup("LIFELINE", "BEAM"),
    createDemoSetup("LIFELINE", "BEAM", false),
    createDemoSetup("LIFELINE", "POST"),
    createDemoSetup("LANYARD", "POST"),
    createDemoSetup("LANYARD", "BEAM"),
    createDemoSetup("LANYARD", "FOOT"),
    LANYARD_HIGH,
  ];
  for (const setup of setups) {
    for (const overrides of [{}, { deckHeight: 2.5 }, { deckHeight: 10 }, { swingLimit: 0.2 }]) {
      const check = createPositionChecker(setup, overrides);
      for (let x = -4; x <= 4; x += 0.0737) {
        for (let y = -1; y <= 4; y += 0.211) {
          const w = vec2(x, y);
          assert.equal(
            check(w),
            evaluate(setup, w, overrides).status === "clear",
            JSON.stringify([setup.connector, setup.anchor.height, overrides, w]),
          );
        }
      }
    }
  }
});

test("an obstacle covering the anchor point makes the zone empty and fails at r = 0", () => {
  const setup: Setup = {
    ...createDemoSetup("LIFELINE", "BEAM", false),
    obstacles: [{ position: vec2(0.1, 0), radius: 0.5 }],
  };
  assert.equal(evaluate(setup, WORK_SPOT).status, "warning");
  assert.equal(safeRadius(setup).empty, true);
});

test("multiple obstacles: the nearest is reported", () => {
  const setup: Setup = {
    ...createDemoSetup("LIFELINE", "BEAM", false),
    obstacles: [
      { position: vec2(0, 2), radius: 0.1, label: "far" },
      { position: vec2(-1, 0), radius: 0.2, label: "near" },
    ],
  };
  const res = evaluate(setup, vec2(1.2, 0.5), { deckHeight: 6 });
  assert.equal(res.swing?.obstacle?.label, "near");
  assert.equal(res.hazardObstacle?.index, 1);
  close(safeRadius(setup).radius, 0.8);
});

test("figure rests under the anchor and starts where the wearer stands", () => {
  const r = evaluate(createDemoSetup("LIFELINE", "BEAM"), vec2(0.6, 0.3));
  assert.ok(r.figure);
  assert.deepEqual(r.figure.restPosition, { x: 0, y: 0 });
  assert.deepEqual(r.figure.startPosition, { x: 0.6, y: 0.3 });
  const drop = lifelineSwingDrop(BEAM_H, Math.hypot(0.6, 0.3));
  close(r.figure.feetDepthBelowDeck, 0.61 + 1.07 + 0.3 + drop, 1e-12);
});

// ---------------------------------------------------------------- robustness

test("free fall: exactly at the rating passes, just over fails, high anchors floor at zero", () => {
  const setup = createDemoSetup("LANYARD", "POST", false);
  assert.equal(evaluate(setup, WORK_SPOT, { deckHeight: 10 }).freeFall?.passes, true);
  const lower: Setup = { ...setup, anchor: { position: WORK_SPOT, height: 1.52 - 0.001 } };
  assert.equal(evaluate(lower, WORK_SPOT, { deckHeight: 10 }).freeFall?.passes, false);
  close(computeFreeFall(2.5, defaultSettings()), 0.85);
  close(computeFreeFall(10, defaultSettings()), 0);
});

test("non-finite inputs are refused, never read as standing under the anchor", () => {
  const beam = createDemoSetup("LIFELINE", "BEAM");
  for (const w of [vec2(NaN, 0), vec2(0, Infinity)]) {
    const r = evaluate(beam, w);
    assert.deepEqual(codes(r), ["INVALID_INPUT"]);
    assert.equal(r.status, "warning");
    assert.equal(r.title, "Cannot check");
    assert.equal(createPositionChecker(beam)(w), false);
  }
  const badAnchors: Setup[] = [
    { ...beam, anchor: { position: vec2(NaN, 0), height: 3.5 } },
    { ...beam, anchor: { position: WORK_SPOT, height: NaN } },
    { ...beam, obstacles: [{ position: vec2(NaN, 0), radius: 0.1 }] },
  ];
  for (const setup of badAnchors) {
    assert.deepEqual(codes(evaluate(setup, vec2(0.2, 0.2))), ["INVALID_INPUT"]);
    assert.equal(computeWorkZone(setup).empty, true);
    assert.equal(createPositionChecker(setup)(vec2(0.2, 0.2)), false);
  }
});

test("odd settings and positions never produce NaN", () => {
  const edge = { point: vec2(0, 0), inward: vec2(0, 1) };
  const setups: Setup[] = [
    {
      connector: "LIFELINE",
      anchor: { position: WORK_SPOT, height: 3.5 },
      obstacles: [{ position: vec2(0, 0), radius: -1 }],
      edge,
    },
    {
      connector: "LANYARD",
      anchor: { position: WORK_SPOT, height: 2.5 },
      obstacles: [],
      edge: { point: vec2(0, 0), inward: vec2(0, 0) },
    },
    createDemoSetup("LANYARD", "POST"),
    createDemoSetup("LIFELINE", "BEAM"),
  ];
  const overrides = [
    {},
    { deckHeight: 0, lanyardLength: 0, swingLimit: 0 },
    { deckHeight: -1, swingLimit: -3, dRingHeight: -1 },
    { deckHeight: NaN, harnessStretch: Infinity },
  ];
  for (const setup of setups) {
    for (const o of overrides) {
      for (const w of [vec2(0, 0), vec2(-1, -1), vec2(1e6, 0), vec2(0.5, 1)]) {
        const res = evaluate(setup, w, o);
        assert.ok(ALL_NUMBERS_FINITE(res), JSON.stringify([setup, o, w]));
        assert.ok(res.lines.length > 0 && res.headline.length > 0);
        assert.ok(!res.lines.some((l) => l.includes("NaN")));
      }
      const zone = computeWorkZone(setup, o);
      assert.ok(zone.polyline.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    }
  }
  close(lanyardSwingDrop(0, 1), 0);
  close(lanyardRadiusForDrop(0, 1), 0);
  close(lifelineSwingDrop(BEAM_H, 0), 0);
});

test("constants carry values in metres and a source string and match the defaults", () => {
  const s = defaultSettings();
  assert.equal(ALL_CONSTANTS.length, Object.keys(s).length);
  for (const c of ALL_CONSTANTS) {
    assert.equal(s[c.id], c.valueMetres);
  }
  assert.deepEqual(
    ALL_CONSTANTS.filter((c) => c.adjustable)
      .map((c) => c.id)
      .sort(),
    ["deckHeight", "swingLimit"],
  );
  close(s.lifelineFreeFall, 0.61);
  close(s.lifelineDeceleration, 1.07);
});

test("settings overrides apply and bad ones fall back", () => {
  const s = resolveSettings({ swingLimit: 0.5, deckHeight: NaN, margin: 9 } as never);
  assert.equal(s.swingLimit, 0.5);
  assert.equal(s.deckHeight, 3);
  assert.equal(resolveSettings({ safetyMargin: -4 }).safetyMargin, 0);
  assert.deepEqual(
    resolveSettings(resolveSettings({ deckHeight: 2.5 })),
    resolveSettings({ deckHeight: 2.5 }),
  );
  const r = evaluate(createDemoSetup("LIFELINE", "BEAM", false), WORK_SPOT, {
    safetyMargin: 1.61,
    deckHeight: 6,
  });
  close(r.clearance?.required ?? NaN, 3.59);
  // the lifeline allowances are separately overridable
  const r2 = evaluate(createDemoSetup("LIFELINE", "BEAM", false), WORK_SPOT, {
    lifelineFreeFall: 0,
    lifelineDeceleration: 1.07,
  });
  close(r2.spare ?? NaN, 1.02);
});

// ---------------------------------------------------------------------------
// v2 presentation helpers (Messages.ts): card second lines and sources pages.
// ---------------------------------------------------------------------------
import {
  LOST_POSITION_DETAIL,
  SOURCES_PAGE_TITLES,
  cardTitle,
  formatDetail,
  formatSpare,
  sourcesPages,
} from "../Assets/Scripts/Core";

test("formatDetail gives the card's second line for each demo state (brief numbers)", () => {
  const s = { deckHeight: 3.0 };
  const foot = evaluate(createDemoSetup("LANYARD", "FOOT"), vec2(0, 0.5), s);
  assert.equal(cardTitle(foot.primary), "Free fall too long");
  assert.equal(formatDetail(foot.failures[0]), "3.35 m, limit 1.83 m");

  const post = evaluate(createDemoSetup("LANYARD", "POST"), vec2(0, 0.5), s);
  assert.equal(cardTitle(post.primary), "Clearance short");
  assert.equal(formatDetail(post.failures[0]), "Short by 0.81 m");

  const swing = evaluate(createDemoSetup("LIFELINE", "BEAM"), vec2(1.05, 0), s);
  const sw = swing.failures.filter((f) => f.code === "SWING_HAZARD")[0];
  assert.ok(sw);
  assert.equal(formatDetail(sw), "Column in the swing path");

  const outOfReach = evaluate(createDemoSetup("LANYARD", "BEAM"), vec2(0, 0.5), s);
  assert.equal(outOfReach.primary, "ANCHOR_OUT_OF_REACH");
  assert.equal(formatDetail(outOfReach.failures[0]), "Rope 1.83 m, anchor at 1.98 m");

  const lowLifeline = evaluate(createDemoSetup("LIFELINE", "FOOT"), vec2(0, 0.5), s);
  assert.equal(lowLifeline.primary, "LIFELINE_NEEDS_OVERHEAD_ANCHOR");
  assert.equal(formatDetail(lowLifeline.failures[0]), "Anchor is 1.52 m below D-ring");
  const levelLifeline = evaluate(createDemoSetup("LIFELINE", "POST"), vec2(0, 0.5), s);
  assert.equal(formatDetail(levelLifeline.failures[0]), "Anchor level with your D-ring");
});

test("formatDetail covers the swing-limit, edge and invalid-input lines and rounds bad numbers up", () => {
  const swingLimit: SwingFailure = {
    code: "SWING_HAZARD",
    swingDrop: 1.281,
    limit: 1.2,
    r: 2,
    reasons: ["LIMIT"],
    obstacle: null,
  };
  assert.equal(formatDetail(swingLimit), "Drop 1.29 m, limit 1.20 m");
  assert.equal(
    formatDetail({ code: "BEYOND_EDGE", beyondBy: 0.291 }),
    "0.30 m beyond the roof edge",
  );
  assert.equal(
    formatDetail({ code: "INVALID_INPUT", what: "WEARER_POSITION" }),
    LOST_POSITION_DETAIL,
  );
  assert.equal(formatDetail({ code: "INVALID_INPUT", what: "ANCHOR" }), "Set-up data missing");
  const lost = evaluate(createDemoSetup("LIFELINE", "BEAM"), vec2(NaN, 0.5));
  assert.equal(cardTitle(lost.primary), "Cannot check");
  assert.equal(formatDetail(lost.failures[0]), "Position lost. Stand still.");
});

test("formatSpare rounds spare down and never shows a negative spare", () => {
  // At the work spot under the beam (r = 0) the brief's 0.41 m holds.
  const clear = evaluate(createDemoSetup("LIFELINE", "BEAM"), WORK_SPOT, { deckHeight: 3.0 });
  assert.equal(clear.status, "clear");
  assert.equal(cardTitle(clear.primary), "Clear");
  assert.equal(formatSpare(clear.spare as number), "0.41 m spare");
  assert.equal(formatSpare(0.419), "0.41 m spare");
  assert.equal(formatSpare(-0.2), "0.00 m spare");
});

test("sourcesPages splits the sources card without losing or inventing any line", () => {
  const card = describeSources({ deckHeight: 3.0 });
  const pages = sourcesPages(card);
  assert.deepEqual(
    pages.map((p) => p.title),
    [...SOURCES_PAGE_TITLES],
  );
  // Every constant appears exactly once, with the card's own value and source.
  const rows = pages.flatMap((p) => p.rows);
  assert.equal(rows.length, ALL_CONSTANTS.length);
  for (const e of card.entries) {
    const r = rows.filter((x) => x.label === e.label);
    assert.equal(r.length, 1, e.label);
    assert.equal(r[0].label + ": " + r[0].value.replace(" (adjustable)", ""), e.text);
    assert.equal(r[0].source, e.source);
  }
  const all = pages
    .flatMap((p) =>
      p.paragraphs.concat(p.rows.map((r) => r.label + ": " + r.value + " " + r.source)),
    )
    .join("\n");
  assert.ok(all.indexOf(card.disclaimer) >= 0);
  assert.ok(all.indexOf(card.worked) >= 0);
  for (const a of card.assumptions) {
    assert.ok(all.indexOf(a) >= 0, a);
  }
  assert.ok(all.indexOf("Safety margin: 0.61 m") >= 0);
  assert.ok(all.indexOf("Swing-drop limit: 1.20 m (adjustable)") >= 0);
  assert.ok(all.indexOf("17.5 ft") >= 0);
});

import { clearanceBreakdown, fallTimeline, formatSegment } from "../Assets/Scripts/Core";

test("clearanceBreakdown adds up to the clearance needed (rope on the post: 3.81 m)", () => {
  const s = resolveSettings({ deckHeight: 3.0 });
  const ev = evaluate(createDemoSetup("LANYARD", "POST"), vec2(0, 0.5), s);
  const segs = clearanceBreakdown(ev, s);
  assert.deepEqual(segs.map(formatSegment), [
    "Rope 1.83",
    "Absorber 1.07",
    "Stretch 0.30",
    "Margin 0.61",
  ]);
  close(
    segs.reduce((a, x) => a + x.metres, 0),
    (ev.clearance as { required: number }).required,
  );
});

test("clearanceBreakdown for the lifeline adds a swing drop only when off to one side", () => {
  const s = resolveSettings({ deckHeight: 3.0 });
  const under = evaluate(createDemoSetup("LIFELINE", "BEAM"), WORK_SPOT, s);
  const a = clearanceBreakdown(under, s);
  assert.deepEqual(
    a.map((x) => x.label),
    ["Pay-out", "Stopping", "Stretch", "Margin"],
  );
  close(
    a.reduce((t, x) => t + x.metres, 0),
    (under.clearance as { required: number }).required,
  );
  const off = evaluate(createDemoSetup("LIFELINE", "BEAM"), vec2(0, 0.5), s);
  const b = clearanceBreakdown(off, s);
  assert.deepEqual(
    b.map((x) => x.label),
    ["Pay-out", "Stopping", "Stretch", "Swing drop", "Margin"],
  );
  close(
    b.reduce((t, x) => t + x.metres, 0),
    (off.clearance as { required: number }).required,
  );
  // No clearance computed (free fall too long): nothing to show.
  assert.deepEqual(
    clearanceBreakdown(evaluate(createDemoSetup("LANYARD", "FOOT"), WORK_SPOT, s), s),
    [],
  );
});

test("fallTimeline goes from the deck to the core's rest depth through taut and deceleration", () => {
  const s = resolveSettings({ deckHeight: 3.0 });
  const ev = evaluate(createDemoSetup("LANYARD", "POST"), vec2(0, 0.5), s);
  const k = fallTimeline(ev, s);
  assert.deepEqual(
    k.map((x) => x.key),
    ["stepOff", "taut", "decelerated", "rest"],
  );
  assert.equal(k[0].feetDepth, 0);
  close(k[1].feetDepth, 1.83);
  close(k[2].feetDepth, 1.83 + 1.07);
  close(k[3].feetDepth, (ev.figure as { feetDepthBelowDeck: number }).feetDepthBelowDeck);
  for (let i = 1; i < k.length; i++) {
    assert.ok(k[i].at > k[i - 1].at && k[i].feetDepth >= k[i - 1].feetDepth);
  }
  assert.deepEqual(fallTimeline(evaluate(createDemoSetup("LANYARD", "FOOT"), WORK_SPOT, s), s), []);
});

test("floor result: the outcome first, and the figure measured from the right thing", () => {
  const at = (connector: "LANYARD" | "LIFELINE", anchor: "POST" | "BEAM", deckHeight: number) => {
    const c = evaluate(createDemoSetup(connector, anchor), { x: 0, y: 0 }, { deckHeight });
    assert.ok(c.clearance !== null);
    return { c: c.clearance, words: formatFloorResult(c.clearance) };
  };
  // Post and rope on 3.00 m: the feet end below the floor.
  const post = at("LANYARD", "POST", 3.0);
  assert.ok(post.c.feetBelowFloorBy > 0);
  assert.deepEqual(post.words, { words: "Hits the floor", detail: "Needs 0.81 m more room" });
  // Lifeline on 2.50 m: short, but the feet stop above the floor, 0.09 m into the margin.
  const low = at("LIFELINE", "BEAM", 2.5);
  const margin = defaultSettings().safetyMargin;
  assert.equal(low.c.passes, false);
  assert.ok(low.c.feetDepthBelowDeck < low.c.deckHeight);
  close(low.c.feetDepthBelowDeck - (low.c.deckHeight - margin), low.c.shortBy);
  assert.deepEqual(low.words, {
    words: "Too close to the floor",
    detail: "0.09 m inside the safety margin",
  });
  // Lifeline on 3.00 m: the spare is on top of the safety margin already inside the need.
  const clear = at("LIFELINE", "BEAM", 3.0);
  close(clear.c.deckHeight - clear.c.feetDepthBelowDeck - margin, clear.c.spare);
  assert.deepEqual(clear.words, { words: "Clear", detail: "0.41 m beyond the safety margin" });
});
