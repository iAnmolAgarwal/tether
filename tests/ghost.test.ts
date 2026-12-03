/**
 * The drawing geometry of the fall ghost (Assets/Scripts/Lens/TetherGhostLayout):
 * the ladder's bars, the swing path and the label spacing, fed with the core's
 * own results.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clearanceBreakdown,
  createDemoSetup,
  evaluate,
  resolveSettings,
} from "../Assets/Scripts/Core/index";
import {
  ladderBars,
  planSwing,
  swingAt,
  swingRise,
} from "../Assets/Scripts/Lens/TetherGhostLayout";
import { spreadLabels } from "../Assets/Scripts/Lens/TetherScreenLayout";
import { close } from "./helpers";

const settings = resolveSettings();
const total = (bars: { top: number; bottom: number; kind: string }[], kind: string): number =>
  bars.filter((b) => b.kind === kind).reduce((a, b) => a + b.bottom - b.top, 0);

test("ladder: the part below the floor is exactly the core's shortfall", () => {
  const ev = evaluate(createDemoSetup("LANYARD", "POST"), { x: 0, y: 0.5 });
  const bars = ladderBars({
    segments: clearanceBreakdown(ev, settings),
    floorDepth: settings.deckHeight,
    limit: null,
  });
  close(total(bars, "short"), ev.clearance!.shortBy, 1e-9);
  close(total(bars, "spare"), 0);
  close(bars[bars.length - 1].bottom, ev.clearance!.required, 1e-9);
});

test("ladder: a clear fall ends with the core's spare down to the floor", () => {
  const ev = evaluate(createDemoSetup("LIFELINE", "BEAM"), { x: 0, y: 0.5 });
  const bars = ladderBars({
    segments: clearanceBreakdown(ev, settings),
    floorDepth: settings.deckHeight,
    limit: null,
  });
  close(total(bars, "spare"), ev.clearance!.spare, 1e-9);
  close(total(bars, "short"), 0);
  close(bars[bars.length - 1].bottom, settings.deckHeight, 1e-9);
});

test("ladder: free fall is split at the rated limit and at the floor", () => {
  const ev = evaluate(createDemoSetup("LANYARD", "FOOT"), { x: 0, y: 0.5 });
  const f = ev.freeFall!;
  const bars = ladderBars({
    segments: [{ key: "freeFall", metres: f.freeFall }],
    floorDepth: settings.deckHeight,
    limit: f.limit,
  });
  assert.deepEqual(
    bars.map((b) => b.kind),
    ["freeFall", "over", "short"],
  );
  close(total(bars, "freeFall"), f.limit);
  close(total(bars, "short"), f.freeFall - settings.deckHeight);
});

test("swing path rises by the core's swing drop at the radius and stops at the column", () => {
  const ev = evaluate(createDemoSetup("LIFELINE", "BEAM"), { x: 0.6, y: 0.85 });
  assert.equal(ev.primary, "SWING_HAZARD");
  const reach = ev.hazardObstacle!.reachedAtR;
  const plan = planSwing(ev.r!, ev.swing!.drop, reach, 0.26);
  close(swingRise(plan, 0), 0);
  close(swingRise(plan, plan.r), ev.swing!.drop, 1e-9);
  close(swingRise(plan, -plan.r), ev.swing!.drop, 1e-9);
  assert.ok(plan.strikes);
  close(plan.end, reach - 0.26);
  close(swingAt(plan, 0).u, -plan.r, 1e-9);
  close(swingAt(plan, 0.7).u, plan.end);
  assert.ok(swingAt(plan, 0.7).impact > 0);
  assert.equal(swingAt(plan, 0.3).impact, -1);
});

test("swing without a column in reach goes to the far side and back", () => {
  const plan = planSwing(0.8, 0.2, 1.0, 0.26);
  assert.equal(plan.strikes, false);
  close(swingAt(plan, 0.5).u, 0.8, 1e-9);
  close(swingAt(plan, 1).u, -0.8, 1e-9);
  close(swingRise(planSwing(0, 0, null, 0.26), 0), 0);
});

test("labels never sit closer than the gap and keep their order", () => {
  const wanted = [0, 1, 1.05, 1.1, 5];
  const placed = spreadLabels(wanted, 1);
  for (let i = 0; i + 1 < placed.length; i++) {
    assert.ok(placed[i + 1] - placed[i] >= 1 - 1e-9);
  }
  close(placed[4], 5);
  // Already apart: left where they are.
  assert.deepEqual(spreadLabels([3, 0, 6], 1), [3, 0, 6]);
});
