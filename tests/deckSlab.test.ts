import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANCHOR_NAMES,
  CONNECTOR_NAMES,
  DeckRect,
  createDemoSetup,
  deckRectStatus,
  evaluate,
  edgeWarning,
  formatWarningChip,
  nearestDeckPoint,
  vec2,
  wayTo,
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

/** The roof as the Lens warns about it: only the fall edge (y = 0) is open. */
const OPEN: DeckRect = { minX: -Infinity, maxX: Infinity, minY: 0, maxY: Infinity };
const at = (y: number) => deckRectStatus(OPEN, vec2(0, y));

test("only the open edge warns: the kerbed sides and back never do", () => {
  for (const p of [vec2(-4, 2), vec2(4.5, 2), vec2(0, 5)]) {
    const s = deckRectStatus(OPEN, p);
    assert.equal(s.onDeck, true, "drawn deck is never past the edge");
    assert.equal(edgeWarning(s, 0.75, "behind"), null);
  }
  assert.equal(deckRectStatus(OPEN, vec2(-4, -0.1)).onDeck, false);
});

test("edge warning: starts within the caution distance, rounded down, with the way to step", () => {
  assert.equal(edgeWarning(at(0.75), 0.75, "behind"), null);
  assert.deepEqual(edgeWarning(at(0.509), 0.75, "behind"), {
    level: "near",
    title: "Roof edge 0.50 m ahead",
    action: "Step back",
    way: "behind",
  });
  assert.equal(edgeWarning(at(0.5), 0.75, "ahead")?.title, "Roof edge 0.50 m behind you");
  assert.equal(edgeWarning(at(0.5), 0.75, "left")?.title, "Roof edge 0.50 m to your right");
  assert.equal(edgeWarning(at(0.5), 0.75, "right")?.action, "Step right");
});

test("edge warning: at the edge it says move away; past it the same warning says how far", () => {
  assert.equal(edgeWarning(at(0.05), 0.75, "behind")?.title, "Roof edge 0.05 m ahead");
  assert.equal(edgeWarning(at(0.049), 0.75, "behind")?.title, "At roof edge: move away");
  assert.equal(edgeWarning(at(0), 0.75, "behind")?.level, "at");
  assert.deepEqual(edgeWarning(at(-0.301), 0.75, "behind"), {
    level: "past",
    title: "Past the roof edge: 0.31 m",
    action: "Step back to the roof",
    way: "behind",
  });
  assert.equal(edgeWarning(deckRectStatus(OPEN, vec2(NaN, 0)), 0.75, "behind"), null);
});

test("which way: from the wearer's facing, holding at the boundaries", () => {
  const roof = vec2(0, 1);
  // Facing over the edge (towards -y), the roof is behind; with one's back to the edge, ahead.
  assert.equal(wayTo(vec2(0, -1), roof), "behind");
  assert.equal(wayTo(vec2(0, 1), roof), "ahead");
  // Facing along the edge towards +x with the drop on the right-hand side: the roof is left.
  assert.equal(wayTo(vec2(0, -1), vec2(1, 0)), "right");
  assert.equal(wayTo(vec2(1, 0), roof), "right");
  assert.equal(wayTo(vec2(-1, 0), roof), "left");
  const rad = (50 * Math.PI) / 180;
  const turned = vec2(Math.sin(rad), Math.cos(rad));
  assert.equal(wayTo(turned, roof), "right");
  assert.equal(wayTo(turned, roof, "ahead"), "ahead", "holds near the boundary");
  assert.equal(wayTo(vec2(0, 0), roof, "left"), "left");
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
  assert.equal(formatWarningChip("Clearance short", post.failures[0]), "Clearance short by 0.81 m");
  const foot = evaluate(createDemoSetup("LANYARD", "FOOT"), vec2(0, 0.5), { deckHeight: 3 });
  assert.equal(
    formatWarningChip("Free fall too long", foot.failures[0]),
    "Free fall too long: 3.35 m",
  );
  assert.equal(
    formatWarningChip("Past the roof edge", { code: "BEYOND_EDGE", beyondBy: 0.201 }),
    "Past the roof edge: 0.21 m",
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
