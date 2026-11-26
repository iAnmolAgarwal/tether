/**
 * TetherGlanceCue: during set-up, one small line just above the console, a
 * down chevron with "Look down to choose", for a wearer whose level gaze shows
 * only the console's top line.
 *
 * Owns: the cue's plate, chevron and text, drawn in the console's plane so it
 * rides on the console's top edge and can never lie over it; showing, hiding.
 * Must not: decide when it shows (TetherMain says: set-up under way and the
 * option row out of view).
 */
import { LineMesh, showMesh } from "./TetherGeom";
import {
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  PLATE_FILL,
  child,
  flatMaterial,
  makeText,
  withAlpha,
} from "./TetherTheme";

const TEXT = "Look down to choose";
/** Text cap height, the chevron's width, the gap between them and the plate's padding (local units). */
const CAP_HEIGHT = 0.9;
const CHEVRON = 1.1;
const GAP = 0.7;
const PAD = 0.8;
const HALF_HEIGHT = CAP_HEIGHT * 1.15;
/** Clear space between the console's top edge and the cue's plate. */
const RISE = 0.5;

export class TetherGlanceCue {
  private readonly root: SceneObject;

  /** Builds the cue, hidden, under `parent` (the object the console is drawn in). */
  constructor(parent: SceneObject, unlit: Material) {
    this.root = child(parent, "GlanceCue");
    const half = (CHEVRON + GAP + TEXT.length * CAP_HEIGHT * CHAR_WIDTH_PER_CAP) / 2;
    const plate = new LineMesh();
    plate.addQuad(
      new vec3(-half - PAD, -HALF_HEIGHT, -0.05),
      new vec3(half + PAD, -HALF_HEIGHT, -0.05),
      new vec3(half + PAD, HALF_HEIGHT, -0.05),
      new vec3(-half - PAD, HALF_HEIGHT, -0.05),
    );
    showMesh(
      child(this.root, "Plate"),
      plate.build(),
      flatMaterial(unlit, withAlpha(PLATE_FILL, 0.85), true),
    ).setRenderOrder(ORDER.hudPlate);
    // A down chevron: two strokes, no shaft.
    const cx = -half + CHEVRON / 2;
    const tip = new vec3(cx, -CHEVRON * 0.3, 0);
    const chevron = new LineMesh();
    chevron.addSegment(new vec3(cx - CHEVRON / 2, CHEVRON * 0.3, 0), tip, 0.2);
    chevron.addSegment(new vec3(cx + CHEVRON / 2, CHEVRON * 0.3, 0), tip, 0.2);
    showMesh(
      child(this.root, "Chevron"),
      chevron.build(),
      flatMaterial(unlit, COLOR.ice, true),
    ).setRenderOrder(ORDER.hudLine);
    const label = child(this.root, "Label");
    label.getTransform().setLocalPosition(new vec3(-half + CHEVRON + GAP, 0, 0));
    makeText(label, TEXT, { capCm: CAP_HEIGHT, align: "left", color: COLOR.ice });
    this.root.enabled = false;
  }

  /** Shows the cue resting above `consoleTopY` (the parent's local units), or hides it. */
  update(shown: boolean, consoleTopY: number): void {
    if (shown) {
      this.root.getTransform().setLocalPosition(new vec3(0, consoleTopY + RISE + HALF_HEIGHT, 0));
    }
    if (this.root.enabled !== shown) {
      this.root.enabled = shown;
    }
  }
}
