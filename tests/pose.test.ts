/**
 * The full-size worker's postures (Assets/Scripts/Lens/TetherGhostPose): the
 * lowest point is where the core says the feet are, nothing goes below it, and
 * the limbs keep their lengths.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOOT_R,
  HANG_DROP_CM,
  Joint,
  LANDING_DROP_CM,
  MIN_DROP_CM,
  SHIN_CM,
  STRIKE_DROP_CM,
  THIGH_CM,
  ghostPose,
  jointsOf,
} from "../Assets/Scripts/Lens/TetherGhostPose";
import { close } from "./helpers";

const length = (a: Joint, b: Joint): number => Math.hypot(a.x - b.x, a.y - b.y, a.f - b.f);
const lowest = (kind: "hang" | "strike", drop: number): number => {
  const p = ghostPose(kind, drop);
  return Math.min(...p.toes.map((t) => t.y - BOOT_R), ...p.ankles.map((a) => a.y - BOOT_R));
};

test("pose: hanging, the soles are the standing D-ring height below the D-ring", () => {
  close(lowest("hang", HANG_DROP_CM), -HANG_DROP_CM, 0.5);
});

test("pose: standing, upright with the soles the D-ring height below the D-ring", () => {
  const p = ghostPose("stand", HANG_DROP_CM);
  close(Math.min(...p.toes.map((t) => t.y - BOOT_R)), -HANG_DROP_CM, 0.5);
  assert.ok(p.head.y > 0 && Math.abs(p.head.f - p.hips[0].f) < 12, "head over the hips");
});

test("pose: striking, the figure fits the room above the level and goes no lower", () => {
  for (const drop of [STRIKE_DROP_CM, LANDING_DROP_CM, 100, 80, 60, MIN_DROP_CM]) {
    close(lowest("strike", drop), -drop, 1);
    for (const j of jointsOf(ghostPose("strike", drop))) {
      assert.ok(j.y >= -drop - 1e-6, "joint below the level at drop " + drop);
    }
  }
  assert.equal(ghostPose("strike", 5).drop, MIN_DROP_CM);
});

test("pose: legs keep their lengths and the knees bend", () => {
  for (const [kind, drop] of [
    ["hang", HANG_DROP_CM],
    ["strike", STRIKE_DROP_CM],
    ["strike", LANDING_DROP_CM],
  ] as const) {
    const p = ghostPose(kind, drop);
    for (let i = 0; i < 2; i++) {
      close(length(p.hips[i], p.knees[i]), THIGH_CM, 0.01);
      close(length(p.knees[i], p.ankles[i]), SHIN_CM, 0.01);
      assert.ok(length(p.hips[i], p.ankles[i]) < THIGH_CM + SHIN_CM - 1, "knee bent");
      assert.ok(length(p.shoulders[i], p.wrists[i]) < 56, "elbow bent");
    }
  }
});

test("pose: leans forward from the D-ring, further when striking", () => {
  const hang = ghostPose("hang", HANG_DROP_CM);
  assert.ok(hang.head.f > hang.hips[0].f + 20, "head well ahead of the hips");
  assert.ok(hang.hips[0].f < 0, "hips hang behind the D-ring");
  assert.ok(ghostPose("strike", STRIKE_DROP_CM).lean > hang.lean);
});
