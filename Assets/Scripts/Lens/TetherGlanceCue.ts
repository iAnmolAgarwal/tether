/**
 * TetherGlanceCue: during set-up, one small line inside the view, a down
 * chevron with "Look down to choose", for a wearer whose gaze has left the
 * console's options below the window.
 *
 * Owns: the cue's chevron, text and dark backing; placing it low in the
 * window, head-relative, at the first spot clear of the console and the site's
 * rings, labels and sign (TetherScreenLayout.chooseSpot), and hiding it when
 * no spot is clear.
 * Must not: decide when it shows (TetherMain says: set-up under way and the
 * option row below the view).
 */
import { LineMesh, showMesh } from "./TetherGeom";
import { Box, boxAround, chooseSpot, overlapArea } from "./TetherScreenLayout";
import { CHAR_WIDTH_PER_CAP, COLOR, ORDER, child, flatMaterial, makeText } from "./TetherTheme";

const TEXT = "Look down to choose";
/** Sizes are cm at this distance from the eyes. */
const DISTANCE_CM = 90;
/** Text cap height, the chevron's width, the gap between them and the backing round them. */
const CAP_HEIGHT = 1.0;
const CHEVRON = 1.3;
const GAP = 0.8;
const PAD = 0.9;
const HALF_WIDTH = (CHEVRON + GAP + TEXT.length * CAP_HEIGHT * CHAR_WIDTH_PER_CAP) / 2 + PAD;
const HALF_HEIGHT = CAP_HEIGHT * 1.25;

const tan = (deg: number): number => Math.tan((deg * Math.PI) / 180);

/** Spots tried, as angles off the gaze in degrees (right, up): low in the view first. */
const SPOTS: [number, number][] = [
  [0, -14.5],
  [0, -10.5],
  [-6, -14.5],
  [6, -14.5],
  [0, -6.5],
];

export class TetherGlanceCue {
  private readonly root: SceneObject;
  private spot = -1;

  /** Builds the cue, hidden, under `parent`. */
  constructor(parent: SceneObject, unlit: Material) {
    this.root = child(parent, "GlanceCue");
    const patch = new LineMesh();
    patch.addQuad(
      new vec3(-HALF_WIDTH, -HALF_HEIGHT, -0.2),
      new vec3(HALF_WIDTH, -HALF_HEIGHT, -0.2),
      new vec3(HALF_WIDTH, HALF_HEIGHT, -0.2),
      new vec3(-HALF_WIDTH, HALF_HEIGHT, -0.2),
    );
    showMesh(
      child(this.root, "Backing"),
      patch.build(),
      flatMaterial(unlit, new vec4(0, 0, 0, 0.65), true),
    ).setRenderOrder(ORDER.hudPlate);
    // A down chevron: two strokes, no shaft.
    const cx = -HALF_WIDTH + PAD + CHEVRON / 2;
    const tip = new vec3(cx, -CHEVRON * 0.3, 0);
    const chevron = new LineMesh();
    chevron.addSegment(new vec3(cx - CHEVRON / 2, CHEVRON * 0.3, 0), tip, 0.26);
    chevron.addSegment(new vec3(cx + CHEVRON / 2, CHEVRON * 0.3, 0), tip, 0.26);
    showMesh(
      child(this.root, "Chevron"),
      chevron.build(),
      flatMaterial(unlit, COLOR.ice, true),
    ).setRenderOrder(ORDER.hudLine);
    const label = child(this.root, "Label");
    label.getTransform().setLocalPosition(new vec3(-HALF_WIDTH + PAD + CHEVRON + GAP, 0, 0));
    makeText(label, TEXT, { capCm: CAP_HEIGHT, align: "left", color: COLOR.ice });
    this.root.enabled = false;
  }

  /** The corners (world) of the cue while it shows, or null. */
  getCorners(): vec3[] | null {
    if (!this.root.isEnabledInHierarchy) {
      return null;
    }
    const m = this.root.getTransform().getWorldTransform();
    return [
      new vec3(-HALF_WIDTH, HALF_HEIGHT, 0),
      new vec3(HALF_WIDTH, HALF_HEIGHT, 0),
      new vec3(HALF_WIDTH, -HALF_HEIGHT, 0),
      new vec3(-HALF_WIDTH, -HALF_HEIGHT, 0),
    ].map((p) => m.multiplyPoint(p));
  }

  /**
   * Shows the cue low in the view, clear of `keepOff` (world outlines), or
   * hides it (not wanted, or no clear spot).
   */
  update(wanted: boolean, camera: Transform, keepOff: readonly vec3[][]): void {
    if (!wanted) {
      this.root.enabled = false;
      this.spot = -1;
      return;
    }
    const inv = camera.getInvertedWorldTransform();
    const boxes: Box[] = [];
    for (const outline of keepOff) {
      const seen: { u: number; v: number }[] = [];
      for (const p of outline) {
        const l = inv.multiplyPoint(p);
        if (l.z < -5) seen.push({ u: l.x / -l.z, v: l.y / -l.z });
      }
      if (seen.length > 0) boxes.push(boxAround(seen));
    }
    const spots = SPOTS.map(([h, v]) => ({ u: tan(h), v: tan(v) }));
    const wide = (2 * HALF_WIDTH) / DISTANCE_CM;
    const high = (2 * HALF_HEIGHT) / DISTANCE_CM;
    this.spot = chooseSpot(spots, wide, high, boxes, [], this.spot);
    const at = spots[this.spot];
    const own: Box = {
      left: at.u - wide / 2,
      right: at.u + wide / 2,
      bottom: at.v - high / 2,
      top: at.v + high / 2,
    };
    if (boxes.some((b) => overlapArea(own, b) > 0)) {
      this.root.enabled = false;
      return;
    }
    const eye = camera.getWorldPosition();
    const centre = eye
      .add(camera.forward.uniformScale(-DISTANCE_CM))
      .add(camera.right.uniformScale(at.u * DISTANCE_CM))
      .add(camera.up.uniformScale(at.v * DISTANCE_CM));
    const t = this.root.getTransform();
    t.setWorldPosition(centre);
    t.setWorldRotation(quat.lookAt(eye.sub(centre).normalize(), camera.up));
    this.root.enabled = true;
  }

  isShowing(): boolean {
    return this.root.isEnabledInHierarchy;
  }
}
