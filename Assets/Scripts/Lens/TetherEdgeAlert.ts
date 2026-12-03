/**
 * TetherEdgeAlert: the one roof-edge warning. Plain class.
 *
 * Owns: one banner with an arrow towards safety, how far the edge is and which
 * way it lies, and the step to take ("Roof edge 0.50 m ahead · step back"),
 * growing a second line and larger once the wearer is past the edge. It is its
 * own object, not part of the console, so nothing that stands the console down
 * (watching the fall, looking steeply down) can hide it. It stays in the
 * window: head-relative, at the top of the view unless something there is in
 * the way (TetherScreenLayout.chooseSpot), easing between spots. A dark
 * backing takes the Lens's own paint out from behind the words (on the
 * additive display, where the real world is behind, it simply is not drawn).
 * Inputs: the parent object, the unlit material; each frame the words from
 * Core and what to keep off.
 * Must not: decide when the wearer is near the edge or compute a distance.
 */
import { EdgeWarning, Way } from "../Core/index";
import { LineMesh, showMesh } from "./TetherGeom";
import { Box, Line, boxAround, chooseSpot } from "./TetherScreenLayout";
import {
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  child,
  flatMaterial,
  makeText,
  setTextColor,
  withAlpha,
} from "./TetherTheme";

/** The banner's local units are cm at this distance from the eyes. */
const DISTANCE_CM = 90;
const TITLE_CAP = 1.05;
/** These lines run a little narrower than the general estimate (digits, spaces, stops). */
const WIDTH_PER_CAP = CHAR_WIDTH_PER_CAP * 0.94;
const PAD = 1.3;
const ARROW = 2.4;
const ARROW_GAP = 0.8;
const BORDER = 0.32;
/** Past the edge the banner is this much larger. */
const PAST_SCALE = 1.35;
/** Seconds the banner takes to move to a new spot, and to settle after it appears. */
const EASE_SECONDS = 0.12;
const POP_SECONDS = 0.25;
const ORDER_BASE = ORDER.hudText + 20;

const tan = (deg: number): number => Math.tan((deg * Math.PI) / 180);

/** Half the window the banner must stay wholly inside, degrees across and up. */
const INSIDE_W_DEG = 15.2;
const INSIDE_H_DEG = 17.9;

/** Spots tried, as angles off the gaze in degrees (right, up): the top of the view first. */
const NEAR_SPOTS: [number, number][] = [
  [0, 15.8],
  [-4.5, 15.8],
  [4.5, 15.8],
  [0, 12.4],
  [-4.5, 12.4],
  [4.5, 12.4],
  [0, -15.8],
  [-4.5, -15.8],
  [4.5, -15.8],
  [0, 8.5],
  [0, -12],
  [0, -8],
];
const PAST_SPOTS: [number, number][] = [
  [0, 3],
  [0, 10],
  [0, -8],
];

/** The tail-and-head arrow pointing up, turned for each way. */
const TURN_DEG: { [K in Way]: number } = { ahead: 0, right: -90, behind: 180, left: 90 };

export class TetherEdgeAlert {
  private readonly root: SceneObject;
  private readonly backing: SceneObject;
  private readonly border: SceneObject;
  private readonly arrow: SceneObject;
  private readonly title: Text;
  private readonly action: Text;
  private readonly backingMat: Material;
  private readonly borderMat: Material;
  private readonly arrowMat: Material;
  private warning: EdgeWarning | null = null;
  private key = "";
  private width = 0;
  private height = 0;
  private spot = -1;
  private at: { u: number; v: number } | null = null;
  private shownFor = 0;

  constructor(parent: SceneObject, unlit: Material) {
    this.root = child(parent, "EdgeAlert");
    this.backing = child(this.root, "Backing");
    this.border = child(this.root, "Border");
    this.arrow = child(this.root, "Arrow");
    this.backingMat = flatMaterial(unlit, new vec4(0, 0, 0, 0.72), true);
    this.borderMat = flatMaterial(unlit, COLOR.amber, true);
    this.arrowMat = flatMaterial(unlit, COLOR.amber, true);
    const text = (name: string): Text =>
      makeText(child(this.root, name), "", {
        capCm: TITLE_CAP,
        align: "left",
        order: ORDER_BASE + 3,
      });
    this.title = text("Title");
    this.action = text("Action");
    this.root.enabled = false;
  }

  /** Shows these words, or hides the banner (null). */
  set(warning: EdgeWarning | null): void {
    this.warning = warning;
    if (!warning) {
      this.root.enabled = false;
      this.at = null;
      this.spot = -1;
      this.shownFor = 0;
      return;
    }
    const key = [warning.level, warning.title, warning.action, warning.way].join("|");
    if (key !== this.key) {
      const jumped = this.key.split("|")[0] !== warning.level;
      this.key = key;
      this.build(warning);
      if (jumped) {
        this.spot = -1;
        this.at = null;
        this.shownFor = 0;
      }
    }
  }

  isShowing(): boolean {
    return this.warning !== null && this.root.enabled;
  }

  /** The words on show: "title · action", or the title alone at the edge; "" when hidden. */
  getText(): string {
    const w = this.warning;
    if (!w) return "";
    if (w.level === "at") return w.title;
    return w.title + " · " + w.action;
  }

  getLevel(): string {
    return this.warning ? this.warning.level : "none";
  }

  getTransform(): Transform {
    return this.root.getTransform();
  }

  /** Half the banner's width and height in its own units, with `pad` round it. */
  halfSize(pad: number = 0): { w: number; h: number } {
    return { w: this.width / 2 + pad, h: this.height / 2 + pad };
  }

  /** The corners (world) of the banner, so cues and labels keep off it. */
  getCorners(): vec3[] | null {
    if (!this.isShowing()) return null;
    const m = this.root.getTransform().getWorldTransform();
    const { w, h } = this.halfSize();
    return [new vec3(-w, h, 0), new vec3(w, h, 0), new vec3(w, -h, 0), new vec3(-w, -h, 0)].map(
      (p) => m.multiplyPoint(p),
    );
  }

  /**
   * Puts the banner in the window.
   * @param camera the head
   * @param keepOff outlines (world) of the things it must not cover
   * @param lines polylines (world) it should not cross
   */
  place(camera: Transform, keepOff: readonly vec3[][], lines: readonly vec3[][]): void {
    const w = this.warning;
    if (!w) return;
    const dt = getDeltaTime();
    const past = w.level === "past";
    const scale = past ? PAST_SCALE : 1;
    const wide = (this.width * scale) / DISTANCE_CM;
    const high = (this.height * scale) / DISTANCE_CM;
    const clamp = (x: number, limit: number): number =>
      Math.max(-Math.max(0, limit), Math.min(Math.max(0, limit), x));
    const spots = (past ? PAST_SPOTS : NEAR_SPOTS).map(([h, v]) => ({
      u: clamp(tan(h), tan(INSIDE_W_DEG) - wide / 2),
      v: clamp(tan(v), tan(INSIDE_H_DEG) - high / 2),
    }));
    const inv = camera.getInvertedWorldTransform();
    const seen = (p: vec3): { u: number; v: number } | null => {
      const l = inv.multiplyPoint(p);
      return l.z < -5 ? { u: l.x / -l.z, v: l.y / -l.z } : null;
    };
    const boxes: Box[] = [];
    for (const outline of keepOff) {
      const points = outline.map(seen).filter((p): p is { u: number; v: number } => p !== null);
      if (points.length > 0) boxes.push(boxAround(points));
    }
    const segments: Line[] = [];
    for (const line of lines) {
      for (let i = 0; i + 1 < line.length; i++) {
        const a = seen(line[i]);
        const b = seen(line[i + 1]);
        if (a && b) segments.push([a.u, a.v, b.u, b.v]);
      }
    }
    // Past the edge nothing else matters: it takes the middle of the view.
    this.spot = chooseSpot(spots, wide, high, past ? [] : boxes, past ? [] : segments, this.spot);
    const want = spots[this.spot];
    if (!this.at) {
      this.at = { u: want.u, v: want.v };
    } else {
      const k = Math.min(1, dt / EASE_SECONDS);
      this.at = {
        u: this.at.u + (want.u - this.at.u) * k,
        v: this.at.v + (want.v - this.at.v) * k,
      };
    }
    this.shownFor += dt;
    const pop = 1 + 0.18 * Math.max(0, 1 - this.shownFor / POP_SECONDS);
    // `forward` points out of the back of the head, so the gaze runs along its reverse.
    const eye = camera.getWorldPosition();
    const centre = eye
      .add(camera.forward.uniformScale(-DISTANCE_CM))
      .add(camera.right.uniformScale(this.at.u * DISTANCE_CM))
      .add(camera.up.uniformScale(this.at.v * DISTANCE_CM));
    const t = this.root.getTransform();
    t.setWorldPosition(centre);
    t.setWorldRotation(quat.lookAt(eye.sub(centre).normalize(), camera.up));
    t.setWorldScale(new vec3(scale * pop, scale * pop, scale * pop));
    this.root.enabled = true;
  }

  private build(w: EdgeWarning): void {
    const past = w.level === "past";
    const color = past ? COLOR.alert : COLOR.amber;
    const title = past || w.level === "at" ? w.title : w.title + " · " + w.action.toLowerCase();
    const action = past ? w.action : "";
    const textWidth = Math.max(title.length, action.length) * TITLE_CAP * WIDTH_PER_CAP;
    this.width = PAD * 2 + ARROW + ARROW_GAP + textWidth;
    this.height = past ? 6.4 : 3.8;
    const left = -this.width / 2 + PAD + ARROW + ARROW_GAP;
    const place = (t: Text, text: string, y: number, c: vec4): void => {
      t.text = text;
      setTextColor(t, c);
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(left, y, 0.2));
      t.getSceneObject().enabled = text !== "";
    };
    place(this.title, title, past ? 1.2 : 0, past ? color : COLOR.text);
    place(this.action, action, -1.35, COLOR.text);

    const outline = roundedOutline(this.width / 2, this.height / 2, 1.5);
    const fill = new LineMesh();
    for (let i = 0; i < outline.length; i++) {
      fill.addTriangle(vec3.zero(), outline[i], outline[(i + 1) % outline.length]);
    }
    showMesh(this.backing, fill.build(), this.backingMat).setRenderOrder(ORDER_BASE);
    const rim = new LineMesh();
    rim.addFlatRibbon(outline, BORDER, new vec3(0, 0, 1), true);
    this.borderMat.mainPass.baseColor = withAlpha(color, 1);
    showMesh(this.border, rim.build(), this.borderMat).setRenderOrder(ORDER_BASE + 1);

    const size = past ? ARROW * 1.25 : ARROW;
    const turn = quat.angleAxis((TURN_DEG[w.way] * Math.PI) / 180, new vec3(0, 0, 1));
    const p = (x: number, y: number): vec3 => turn.multiplyVec3(new vec3(x * size, y * size, 0));
    const head = new LineMesh();
    head.addSegment(p(0, -0.48), p(0, 0.3), 0.42);
    head.addSegment(p(-0.36, 0.1), p(0, 0.48), 0.42);
    head.addSegment(p(0.36, 0.1), p(0, 0.48), 0.42);
    this.arrowMat.mainPass.baseColor = withAlpha(color, 1);
    showMesh(this.arrow, head.build(), this.arrowMat).setRenderOrder(ORDER_BASE + 2);
    this.arrow.getTransform().setLocalPosition(new vec3(-this.width / 2 + PAD + ARROW / 2, 0, 0.2));
  }
}

/** The outline of a rectangle of half sizes `w` by `h` with corners of radius `r`. */
function roundedOutline(w: number, h: number, r: number): vec3[] {
  const out: vec3[] = [];
  const corners: [number, number, number][] = [
    [w - r, h - r, 0],
    [-w + r, h - r, 90],
    [-w + r, -h + r, 180],
    [w - r, -h + r, 270],
  ];
  for (const [x, y, from] of corners) {
    for (let i = 0; i <= 6; i++) {
      const a = ((from + 15 * i) * Math.PI) / 180;
      out.push(new vec3(x + Math.cos(a) * r, y + Math.sin(a) * r, 0));
    }
  }
  return out;
}
