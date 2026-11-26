import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANCHOR_NAMES,
  CONNECTOR_NAMES,
  DeckRect,
  createDemoSetup,
  deckRectStatus,
  evaluate,
  formatNearEdge,
  formatWarningChip,
  nearestDeckPoint,
  vec2,
} from "../Assets/Scripts/Core";

const SLAB: DeckRect = { minX: -3, maxX: 3.5, minY: 0, maxY: 4 };

test("deckRectStatus: on the slab gives the distance to the nearest edge", () => {
  const s = deckRectStatus(SLAB, vec2(0, 0.5));
  assert.equal(s.onDeck, true);
  assert.equal(s.beyondBy, 0);
  assert.ok(Math.abs(s.toEdge - 0.5) < 1e-9);
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(-2.8, 2)).toEdge - 0.2) < 1e-9);
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(1, 3.9)).toEdge - 0.1) < 1e-9);
});

test("deckRectStatus: off any side gives the distance past it", () => {
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(0, -0.2)).beyondBy - 0.2) < 1e-9);
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(-3.5, 1)).beyondBy - 0.5) < 1e-9);
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(4, 1)).beyondBy - 0.5) < 1e-9);
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(0, 4.3)).beyondBy - 0.3) < 1e-9);
  // A corner counts diagonally.
  assert.ok(Math.abs(deckRectStatus(SLAB, vec2(3.8, -0.4)).beyondBy - 0.5) < 1e-9);
  assert.equal(deckRectStatus(SLAB, vec2(0, -0.2)).onDeck, false);
});

test("deckRectStatus: a non-finite position never reads as on the deck", () => {
  const s = deckRectStatus(SLAB, vec2(NaN, 0.5));
  assert.equal(s.onDeck, false);
  assert.equal(s.beyondBy, Infinity);
});

test("formatNearEdge rounds the distance left down, and at the edge says to step back", () => {
  assert.equal(formatNearEdge(0.259), "Deck edge 0.25 m away");
  assert.equal(formatNearEdge(0.05), "Deck edge 0.05 m away");
  assert.equal(formatNearEdge(0.049), "At deck edge: step back");
  assert.equal(formatNearEdge(0), "At deck edge: step back");
});

test("nearestDeckPoint: the closest point of the slab on each side, and the point itself on it", () => {
  assert.deepEqual(nearestDeckPoint(SLAB, vec2(0, -0.5)), { x: 0, y: 0 });
  assert.deepEqual(nearestDeckPoint(SLAB, vec2(-3.4, 1)), { x: -3, y: 1 });
  assert.deepEqual(nearestDeckPoint(SLAB, vec2(4, 4.5)), { x: 3.5, y: 4 });
  assert.deepEqual(nearestDeckPoint(SLAB, vec2(1, 2)), { x: 1, y: 2 });
});

test("one name for each anchor and rope", () => {
  assert.deepEqual(ANCHOR_NAMES, {
    FOOT: "At your feet",
    POST: "Shoulder-height post",
    BEAM: "Overhead beam",
  });
  assert.deepEqual(CONNECTOR_NAMES, {
    LANYARD: "1.8 m rope (6 ft)",
    LIFELINE: "Retractable lifeline",
  });
});

test("formatWarningChip: title and the number that matters", () => {
  const post = evaluate(createDemoSetup("LANYARD", "POST"), vec2(0, 0.5), { deckHeight: 3 });
  assert.equal(
    formatWarningChip("Clearance short", post.failures[0]),
    "Clearance short: 0.81 m short",
  );
  const foot = evaluate(createDemoSetup("LANYARD", "FOOT"), vec2(0, 0.5), { deckHeight: 3 });
  assert.equal(
    formatWarningChip("Free fall too long", foot.failures[0]),
    "Free fall too long: 3.35 m",
  );
  assert.equal(
    formatWarningChip("Past the deck edge", { code: "BEYOND_EDGE", beyondBy: 0.201 }),
    "Past the deck edge: 0.21 m",
  );
  const swing = evaluate(createDemoSetup("LIFELINE", "BEAM"), vec2(1.05, 0), { deckHeight: 3 });
  const f = swing.failures.find((x) => x.code === "SWING_HAZARD");
  assert.ok(f !== undefined);
  assert.equal(formatWarningChip("Swing hazard", f!), "Swing hazard: 1.00 m to the column");
  assert.equal(
    formatWarningChip("Needs an overhead anchor", {
      code: "LIFELINE_NEEDS_OVERHEAD_ANCHOR",
      heightAboveDRing: 0,
    }),
    "Needs an overhead anchor",
  );
});
