import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANCHOR_NAMES,
  CONNECTOR_NAMES,
  DemoAnchor,
  Connector,
  FailureCode,
  FixSuggestion,
  LOST_POSITION_DETAIL,
  SetupOption,
  Setup,
  clearanceBreakdown,
  createDemoSetup,
  describeSources,
  evaluate,
  formatClearChip,
  formatConsequence,
  formatFix,
  formatFromAnchor,
  formatMetresDown,
  formatPageLabel,
  formatSegmentMetres,
  PROBLEM_STATEMENT,
  prettyFormula,
  readingPages,
  resolveSettings,
  safeRadius,
  suggestFix,
  vec2,
  workedLink,
} from "../Assets/Scripts/Core";

/** Every anchor and rope combination of the demo site, as the Lens offers them. */
function options(withColumn: boolean = true): SetupOption[] {
  const out: SetupOption[] = [];
  for (const a of ["FOOT", "POST", "BEAM"] as DemoAnchor[]) {
    for (const c of ["LANYARD", "LIFELINE"] as Connector[]) {
      out.push({
        anchorLabel: ANCHOR_NAMES[a],
        connectorLabel: CONNECTOR_NAMES[c],
        setup: createDemoSetup(c, a, withColumn),
      });
    }
  }
  return out;
}

function firstFailure(setup: Setup, x: number, y: number, settings = {}) {
  const ev = evaluate(setup, vec2(x, y), settings);
  assert.ok(ev.failures.length > 0, "expected a failure");
  return ev.failures[0];
}

function fixFor(setup: Setup, x: number, y: number, settings = {}, withColumn = true) {
  return suggestFix({ current: setup, alternatives: options(withColumn) }, vec2(x, y), settings);
}

function expectCode(code: FailureCode, actual: FailureCode): void {
  assert.equal(actual, code);
}

test("free fall too long: consequence names the fall and the rating; fix is the beam and lifeline", () => {
  const setup = createDemoSetup("LANYARD", "FOOT");
  const f = firstFailure(setup, 0, 0.5);
  expectCode("FREE_FALL_TOO_LONG", f.code);
  assert.equal(
    formatConsequence(f),
    "You fall 3.35 m before the rope tightens. It is rated for 1.83 m",
  );
  const fix = fixFor(setup, 0, 0.5);
  assert.deepEqual(fix, {
    kind: "SWITCH",
    anchorLabel: "Overhead beam",
    connectorLabel: "Retractable lifeline",
    stayWithin: null,
  });
  assert.equal(formatFix(fix!), "Try: Overhead beam + Retractable lifeline");
});

test("clearance short with the feet through the floor: 'You would hit the floor'", () => {
  const setup = createDemoSetup("LANYARD", "POST");
  const f = firstFailure(setup, 0, 0.5);
  expectCode("CLEARANCE_SHORT", f.code);
  assert.equal(formatConsequence(f), "You would hit the floor: 0.81 m short");
  assert.equal(formatFix(fixFor(setup, 0, 0.5)!), "Try: Overhead beam + Retractable lifeline");
});

test("clearance short inside the margin: feet above the floor, margin breached", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const settings = { deckHeight: 2.5 };
  const f = firstFailure(setup, 0, 0, settings);
  expectCode("CLEARANCE_SHORT", f.code);
  assert.equal(
    formatConsequence(f, settings),
    "You stop inside the 0.61 m safety margin: 0.09 m short",
  );
  // No anchor and rope combination passes at 2.50 m.
  const fix = fixFor(setup, 0, 0, settings);
  assert.deepEqual(fix, { kind: "NONE" });
  assert.equal(formatFix(fix!), "No safe set-up at this drop height");
});

test("lifeline swing uses up the spare: fix is the distance from under the anchor", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM", false);
  const f = firstFailure(setup, 1.5, 0);
  expectCode("CLEARANCE_SHORT", f.code);
  const fix = fixFor(setup, 1.5, 0, {}, false);
  assert.equal(fix!.kind, "STAY_WITHIN");
  const r = safeRadius(setup).radius;
  assert.equal(formatFix(fix!), "Stay within " + formatMetresDown(r) + " of the anchor");
  assert.equal(formatFix(fix!), "Stay within 1.33 m of the anchor");
  // The suggestion is right: just inside it passes, just outside it fails.
  assert.equal(evaluate(setup, vec2(r - 0.01, 0)).status, "clear");
  assert.equal(evaluate(setup, vec2(r + 0.01, 0)).status, "warning");
});

test("swing into the column: consequence names it, fix is to stay within 1.00 m", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const f = firstFailure(setup, 1.05, 0);
  expectCode("SWING_HAZARD", f.code);
  assert.equal(formatConsequence(f), "A fall here swings you into the column");
  const fix = fixFor(setup, 1.05, 0);
  assert.equal(formatFix(fix!), "Stay within 1.00 m of the anchor");
  assert.equal(evaluate(setup, vec2(0.95, 0)).status, "clear");
});

test("swing over the swing-drop limit: consequence gives the drop and limit", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM", false);
  const settings = { swingLimit: 0.1 };
  const f = firstFailure(setup, 0.8, 0, settings);
  expectCode("SWING_HAZARD", f.code);
  assert.equal(
    formatConsequence(f, settings),
    "A fall here swings you down 0.16 m. The limit is 0.10 m",
  );
  const fix = fixFor(setup, 0.8, 0, settings, false);
  assert.equal(fix!.kind, "STAY_WITHIN");
  assert.equal(formatFix(fix!), "Stay within 0.63 m of the anchor");
});

test("lifeline on a low anchor: consequence, and the fix moves to the beam", () => {
  const foot = createDemoSetup("LIFELINE", "FOOT");
  const f = firstFailure(foot, 0, 0.5);
  expectCode("LIFELINE_NEEDS_OVERHEAD_ANCHOR", f.code);
  assert.equal(
    formatConsequence(f),
    "A lifeline only catches you from overhead: this anchor is 1.52 m below your D-ring",
  );
  assert.equal(formatFix(fixFor(foot, 0, 0.5)!), "Try: Overhead beam + Retractable lifeline");
  const post = createDemoSetup("LIFELINE", "POST");
  assert.equal(
    formatConsequence(firstFailure(post, 0, 0.5)),
    "A lifeline only catches you from overhead: this anchor is level with your D-ring",
  );
});

test("anchor out of reach (set-up): the rope cannot reach the beam", () => {
  const setup = createDemoSetup("LANYARD", "BEAM");
  const f = firstFailure(setup, 0, 0.5);
  expectCode("ANCHOR_OUT_OF_REACH", f.code);
  assert.match(formatConsequence(f), /^The 1\.83 m rope cannot reach an anchor 1\.9[89] m away$/);
  assert.equal(formatFix(fixFor(setup, 0, 0.5)!), "Try: Overhead beam + Retractable lifeline");
});

test("anchor out of reach (position): fix is to stay within the safe distance", () => {
  const setup = createDemoSetup("LANYARD", "POST", false);
  const settings = { deckHeight: 5 };
  const f = firstFailure(setup, 2.0, 0, settings);
  expectCode("ANCHOR_OUT_OF_REACH", f.code);
  const fix = fixFor(setup, 2.0, 0, settings, false) as FixSuggestion;
  assert.equal(fix.kind, "STAY_WITHIN");
  const r = safeRadius(setup, settings).radius;
  assert.equal(formatFix(fix), "Stay within " + formatMetresDown(r) + " of the anchor");
});

test("past the deck edge: consequence and the direction-neutral 'Return to the roof'", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const f = firstFailure(setup, 0, -0.3);
  expectCode("BEYOND_EDGE", f.code);
  assert.equal(formatConsequence(f), "You are 0.30 m past the roof edge");
  const fix = fixFor(setup, 0, -0.3);
  assert.equal(fix!.kind, "RETURN_TO_DECK");
  assert.equal(formatFix(fix!), "Return to the roof");
});

test("invalid input: lost position and missing set-up data; no fix offered", () => {
  const setup = createDemoSetup("LIFELINE", "BEAM");
  const lost = firstFailure(setup, NaN, 0);
  expectCode("INVALID_INPUT", lost.code);
  assert.equal(formatConsequence(lost), LOST_POSITION_DETAIL);
  assert.deepEqual(fixFor(setup, NaN, 0), { kind: "NONE" });
  const broken: Setup = { ...setup, anchor: { position: vec2(0, 0), height: NaN } };
  assert.equal(formatConsequence(firstFailure(broken, 0, 0.5)), "Set-up data missing");
});

test("a set-up that already passes gets no fix", () => {
  assert.equal(fixFor(createDemoSetup("LIFELINE", "BEAM"), 0, 0.5), null);
});

test("every suggested switch really passes where the wearer stands", () => {
  const s = resolveSettings();
  for (const o of options()) {
    for (const p of [vec2(0, 0.5), vec2(0.5, 0.2), vec2(-0.6, 0.3)]) {
      const fix = suggestFix({ current: o.setup, alternatives: options() }, p, s);
      if (fix !== null && fix.kind === "SWITCH" && fix.stayWithin === null) {
        const chosen = options().filter(
          (x) => x.anchorLabel === fix.anchorLabel && x.connectorLabel === fix.connectorLabel,
        )[0];
        assert.equal(evaluate(chosen.setup, p, s).status, "clear");
      }
    }
  }
});

test("status chip and stack labels carry metres", () => {
  assert.equal(formatClearChip(0.4199), "Clear: 0.41 m spare");
  const ev = evaluate(createDemoSetup("LANYARD", "POST"), vec2(0, 0.5));
  const labels = clearanceBreakdown(ev, resolveSettings()).map(formatSegmentMetres);
  assert.deepEqual(labels, ["Rope 1.83 m", "Absorber 1.07 m", "Stretch 0.30 m", "Margin 0.61 m"]);
  assert.equal(formatFromAnchor(1.0), "1.00 m from the anchor");
});

test("reading pages: six short pages, symbols not ASCII, the worked link line, short citations", () => {
  assert.equal(prettyFormula("sqrt(h^2 + r^2) - h"), "√(h² + r²) − h");
  const s = resolveSettings();
  const card = describeSources(s);
  const pages = readingPages(card, s);
  assert.equal(pages.length, 6);
  assert.deepEqual(
    pages.map((p) => p.title),
    [
      "What this is",
      "Rope and harness",
      "Lifeline and margin",
      "Swing and obstacles",
      "Worked example",
      "Method and limits",
    ],
  );
  // The first page opens with the problem the tool exists to fix, then the disclaimer.
  assert.equal(pages[0].paragraphs[0], PROBLEM_STATEMENT);
  assert.ok(pages[0].paragraphs[1].indexOf("Not a certified safety device") >= 0);
  const all = pages.map((p) => p.paragraphs.join(" ") + p.rows.map((r) => r.value).join(" "));
  assert.ok(all.every((t) => t.indexOf("sqrt(") < 0 && t.indexOf("^2") < 0));
  // "(adjustable)" only on what the Lens has a control for: the drop, not the swing-drop limit.
  const marked = pages
    .flatMap((p) => p.rows)
    .filter((r) => r.value.indexOf("(adjustable)") >= 0)
    .map((r) => r.label);
  assert.deepEqual(marked, ["Drop below the roof"]);
  const worked = pages[4];
  assert.ok(worked.paragraphs[0].indexOf("17.5 ft (5.33 m)") >= 0);
  assert.equal(
    worked.paragraphs[1],
    "With the anchor at D-ring height, 1.52 m above the roof: 5.33 m − 1.52 m = 3.81 m below the roof, what the shoulder-height post needs.",
  );
  assert.equal(workedLink(card.workedTotalMetres, s.dRingHeight), worked.paragraphs[1]);
  // Every stated assumption is still on some page.
  const prose = pages.flatMap((p) => p.paragraphs);
  card.assumptions.forEach((a) =>
    assert.ok(prose.indexOf(prettyFormula(a)) >= 0 || prose.indexOf(a) >= 0, a),
  );
  for (const p of pages) {
    const chars =
      p.paragraphs.join(" ").length +
      p.rows.reduce((n, r) => n + r.label.length + r.value.length + r.source.length, 0);
    assert.ok(p.rows.length <= 5, p.title + " has too many rows");
    assert.ok(chars <= 640, p.title + " is " + chars + " characters");
    // A row's citation fits one line of the card.
    assert.ok(p.rows.every((r) => r.source.length <= 60));
  }
  // Every constant still appears on some page.
  const ids = card.entries.map((e) => e.label);
  for (const label of ids) {
    assert.ok(
      pages.some((p) => p.rows.some((r) => r.label === label)),
      label + " missing",
    );
  }
  assert.equal(formatPageLabel(1, 4), "Page 2 of 4");
});
