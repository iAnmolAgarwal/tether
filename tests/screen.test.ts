/**
 * What the wearer sees (Assets/Scripts/Lens/TetherScreenLayout): the watched
 * test that stands the console down, and the label layout that keeps words in
 * the window and off each other and the ghost.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Box,
  WATCH,
  angleBetweenDeg,
  boxAround,
  chooseSpot,
  offViewHint,
  steepStep,
  inside,
  overlapArea,
  pitchDownDeg,
  placeLabels,
  placeWords,
  segmentHitsBox,
  spreadWithin,
  watchStep,
} from "../Assets/Scripts/Lens/TetherScreenLayout";
import { close } from "./helpers";

test("watched: starts only looking down at the ghost", () => {
  assert.equal(watchStep(false, 5, 70), true);
  assert.equal(watchStep(false, 5, 20), false, "level gaze never watches");
  assert.equal(watchStep(false, 40, 70), false, "ghost far off the gaze");
});

test("watched: hysteresis holds between the two limits and never flickers", () => {
  const angle = (WATCH.enterAngleDeg + WATCH.exitAngleDeg) / 2;
  assert.equal(watchStep(false, angle, 70), false);
  assert.equal(watchStep(true, angle, 70), true);
  const pitch = (WATCH.enterPitchDeg + WATCH.exitPitchDeg) / 2;
  assert.equal(watchStep(false, 5, pitch), false);
  assert.equal(watchStep(true, 5, pitch), true);
});

test("watched: looking up always releases, so the console is never out of reach", () => {
  // The rail rests 12.5 degrees below eye level.
  assert.equal(watchStep(true, 0, 12.5), false);
  assert.equal(watchStep(true, 0, WATCH.exitPitchDeg - 0.1), false);
  assert.ok(WATCH.exitPitchDeg > 12.5 + 18.5, "the row is inside the window when released");
  assert.equal(watchStep(true, WATCH.exitAngleDeg + 0.1, 70), false);
  assert.equal(watchStep(true, NaN, 70), false);
});

test("angles: between directions and below level", () => {
  close(angleBetweenDeg({ x: 1, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }), 90, 1e-9);
  close(angleBetweenDeg({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 180, 1e-9);
  close(pitchDownDeg({ x: 0, y: -1, z: -1 }), 45, 1e-9);
  close(pitchDownDeg({ x: 0, y: 1, z: -1 }), -45, 1e-9);
});

test("rows: spread inside limits, and shrink the gap only when they cannot fit", () => {
  const rows = spreadWithin([0.9, 1, 1.1], 0.2, 0, 1);
  assert.ok(rows[2] <= 1 + 1e-9);
  close(rows[1] - rows[0], 0.2, 1e-9);
  close(rows[2] - rows[1], 0.2, 1e-9);
  const tight = spreadWithin([0, 0, 0], 1, 0, 1);
  close(tight[2] - tight[0], 1, 1e-9);
});

test("boxes and lines", () => {
  const box: Box = { left: 0, right: 1, bottom: 0, top: 1 };
  assert.equal(segmentHitsBox(-1, 0.5, 2, 0.5, box), true, "passes right through");
  assert.equal(segmentHitsBox(-1, -1, 2, -1, box), false, "below");
  assert.equal(segmentHitsBox(-0.5, 0.6, 0.6, 1.7, box), false, "past a corner");
  assert.equal(segmentHitsBox(0.4, 0.4, 0.6, 0.6, box), true, "wholly inside");
  close(overlapArea(box, { left: 0.5, right: 2, bottom: 0.5, top: 2 }), 0.25, 1e-9);
  close(overlapArea(box, { left: 1, right: 2, bottom: 0, top: 1 }), 0);
  assert.deepEqual(
    boxAround([
      { u: 1, v: 2 },
      { u: -1, v: 0 },
    ]),
    { left: -1, right: 1, bottom: 0, top: 2 },
  );
});

const WINDOW: Box = { left: -0.27, right: 0.27, bottom: -0.31, top: 0.31 };
const boxesOf = (
  spots: { left: number; v: number }[],
  wishes: { width: number; height: number }[],
): Box[] =>
  spots.map((s, i) => ({
    left: s.left,
    right: s.left + wishes[i].width,
    bottom: s.v - wishes[i].height / 2,
    top: s.v + wishes[i].height / 2,
  }));

test("labels: inside the window, off each other and off the ghost and the words", () => {
  // A ladder right of the ghost, running out of the top of the window, labels bunched.
  const wishes = [0.45, 0.06, -0.04, -0.07, -0.1].map((v, i) => ({
    u: 0.12 + Math.max(0, v) * 0.3 - i * 0.002,
    v,
    width: 0.1,
    height: 0.037,
  }));
  const ghost: Box = { left: -0.1, right: 0.09, bottom: -0.14, top: 0.1 };
  const words: Box = { left: -0.12, right: 0.12, bottom: -0.27, top: -0.21 };
  const spots = placeLabels(wishes, {
    window: WINDOW,
    keepOff: [ghost, words],
    gap: 0.012,
    side: 1,
  });
  const boxes = boxesOf(spots, wishes);
  boxes.forEach((b, i) => {
    assert.ok(inside(b, WINDOW), "label " + i + " leaves the window");
    close(overlapArea(b, ghost), 0);
    close(overlapArea(b, words), 0);
    boxes.slice(i + 1).forEach((c) => close(overlapArea(b, c), 0));
  });
});

test("labels: change side when the preferred one runs out of the window", () => {
  const wishes = [{ u: 0.22, v: 0, width: 0.12, height: 0.04 }];
  const [spot] = placeLabels(wishes, { window: WINDOW, keepOff: [], gap: 0.01, side: 1 });
  assert.equal(spot.side, -1);
  close(spot.left + 0.12, 0.21, 1e-9);
});

test("labels: with the ghost on the inner side, they stay outside it", () => {
  const wishes = [{ u: 0.12, v: 0, width: 0.1, height: 0.04 }];
  const ghost: Box = { left: -0.05, right: 0.11, bottom: -0.1, top: 0.1 };
  const [spot] = placeLabels(wishes, { window: WINDOW, keepOff: [ghost], gap: 0.01, side: -1 });
  const [box] = boxesOf([spot], wishes);
  assert.ok(inside(box, WINDOW));
  close(overlapArea(box, ghost), 0);
});

test("labels: slide down a flat-lying ladder to stay in the window, and then stay put", () => {
  // Seen from nearly above, the ladder lies almost flat and runs out of the right edge.
  const rail = (v: number): number => 0.17 + 1.2 * v;
  const wishes = [0.02, -0.03, -0.07, -0.1].map((v) => ({
    u: rail(v),
    v,
    width: 0.09,
    height: 0.035,
    low: v - 0.04,
    high: v + 0.02,
  }));
  const ghost: Box = { left: -0.12, right: 0.0, bottom: -0.15, top: 0.1 };
  const room = { window: WINDOW, keepOff: [ghost], gap: 0.008, side: 1 as const, rail };
  const spots = placeLabels(wishes, room);
  const boxes = boxesOf(spots, wishes);
  boxes.forEach((b, i) => {
    assert.ok(inside(b, WINDOW), "label " + i + " leaves the window");
    close(overlapArea(b, ghost), 0);
    for (let v = b.bottom; v <= b.top; v += 0.004) {
      assert.ok(rail(v) <= b.left || rail(v) >= b.right, "label " + i + " lies on the ladder");
    }
    boxes.slice(i + 1).forEach((c) => close(overlapArea(b, c), 0));
    assert.ok(spots[i].from >= wishes[i].low && spots[i].from <= wishes[i].high);
  });
  assert.deepEqual(placeLabels(wishes, { ...room, previous: spots }), spots);
});

test("labels: stand clear of the slanted ladder over their whole height", () => {
  const rail = (v: number): number => 0.18 + 0.4 * v;
  const wishes = [0.2, 0.05, -0.1].map((v) => ({ u: rail(v), v, width: 0.09, height: 0.05 }));
  const spots = placeLabels(wishes, { window: WINDOW, keepOff: [], gap: 0.01, side: 1, rail });
  boxesOf(spots, wishes).forEach((b, i) => {
    assert.ok(inside(b, WINDOW), "label " + i + " leaves the window");
    for (let v = b.bottom; v <= b.top; v += 0.005) {
      assert.ok(rail(v) < b.left || rail(v) > b.right, "label " + i + " lies on the ladder");
    }
  });
});

test("words: stay where wanted when clear, else move off the figure, inside the window", () => {
  assert.deepEqual(placeWords(0, -0.2, 0.2, 0.04, [], WINDOW), { u: 0, v: -0.2 });
  const figure: Box = { left: -0.15, right: 0.15, bottom: -0.31, top: 0.1 };
  const at = placeWords(0, -0.4, 0.2, 0.04, [figure], WINDOW);
  const box = { left: at.u - 0.1, right: at.u + 0.1, bottom: at.v - 0.02, top: at.v + 0.02 };
  assert.ok(inside(box, WINDOW));
  close(overlapArea(box, figure), 0);
});

test("steeply down: the console stands down past 50 degrees and returns above 44", () => {
  assert.equal(steepStep(false, 49), false);
  assert.equal(steepStep(false, 50), true);
  assert.equal(steepStep(true, 45), true);
  assert.equal(steepStep(true, 43), false);
  assert.equal(steepStep(false, -30), false, "looking up never stands it down");
});

test("warning spot: first clear one, held while clear, and never none", () => {
  const spots = [
    { u: 0, v: 0.28 },
    { u: 0, v: -0.28 },
  ];
  const top: Box = { left: -0.1, right: 0.1, bottom: 0.2, top: 0.33 };
  const bottom: Box = { left: -0.01, right: 0.01, bottom: -0.3, top: -0.26 };
  assert.equal(chooseSpot(spots, 0.3, 0.04, []), 0);
  assert.equal(chooseSpot(spots, 0.3, 0.04, [top]), 1);
  assert.equal(chooseSpot(spots, 0.3, 0.04, [], [], 1), 1, "held while it is clear");
  assert.equal(chooseSpot(spots, 0.3, 0.04, [bottom], [], 1), 0, "leaves it once covered");
  assert.equal(chooseSpot(spots, 0.3, 0.04, [top, bottom]), 1, "least covered");
  assert.equal(chooseSpot(spots, 0.3, 0.04, [], [[-1, 0.28, 1, 0.28]]), 1, "a line counts");
});

test("view hint: in the window, or which way to look", () => {
  assert.equal(offViewHint({ x: 0, y: 0, z: -100 }, 15, 18), "view");
  assert.equal(offViewHint({ x: 0, y: 90, z: -100 }, 15, 18), "up");
  assert.equal(offViewHint({ x: 0, y: -80, z: -100 }, 15, 18), "down");
  assert.equal(offViewHint({ x: 90, y: 0, z: -100 }, 15, 18), "right");
  assert.equal(offViewHint({ x: -90, y: 10, z: -100 }, 15, 18), "left");
  assert.equal(offViewHint({ x: -5, y: 0, z: 100 }, 15, 18), "left", "behind");
  const edge = 100 * Math.tan((17.5 * Math.PI) / 180);
  assert.equal(offViewHint({ x: 0, y: edge, z: -100 }, 15, 18), "view");
  assert.equal(offViewHint({ x: 0, y: edge, z: -100 }, 15, 18, "up"), "up", "holds");
});
