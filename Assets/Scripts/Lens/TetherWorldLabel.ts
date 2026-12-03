/**
 * TetherWorldLabel: text that stands in the world beside the fall ghost and
 * faces the wearer. Plain module.
 *
 * Owns: the view basis at a point (facing the wearer, screen right, screen
 * up), and a label that holds a readable angle at any distance. Labels turn
 * with the head's heading and also lean back with its pitch: from the roof the
 * ghost is seen from almost straight above, where upright text would be edge-on,
 * and text turned towards the eyes point by point would roll on screen. They
 * stay level (never roll with the head).
 * Positions are in the host's local frame (SiteRoot's, so +Y is up).
 */
import { LineMesh, showMesh } from "./TetherGeom";
import {
  CHAR_WIDTH_PER_CAP,
  ORDER,
  child,
  makeText,
  setTextColor,
  flatMaterial,
} from "./TetherTheme";

/** The cap height a label's text is made at; the object is scaled to the size wanted, cm. */
const BASE_CAP = 10;
/** A line of text's box in cap heights (as TetherTheme measured). */
export const LINE_BOX_CAPS = 1.71;
/** The smallest cap height drawn in the world, cm. */
const MIN_CAP_CM = 4.5;

export interface View {
  toEye: vec3;
  right: vec3;
  up: vec3;
  /** Distance from the eyes, cm. */
  dist: number;
}

/** The wearer's head, in the host's local frame. */
export interface Head {
  eye: vec3;
  /** Unit vector out of the back of the head (against the gaze). */
  back: vec3;
  /** The head's right (need not be level). */
  right: vec3;
}

/** The directions a flat thing at `at` needs to sit level and square to the gaze. */
export function viewFrom(head: Head, at: vec3): View {
  const flat = new vec3(head.right.x, 0, head.right.z);
  const level = flat.length > 1e-3 ? flat.normalize() : vec3.right();
  const up = head.back.cross(level).normalize();
  return {
    toEye: level.cross(up).normalize(),
    right: level,
    up,
    dist: Math.max(1, head.eye.distance(at)),
  };
}

/** A point in window coordinates (tangents off the gaze) with its depth along it, cm. */
export interface Seen {
  u: number;
  v: number;
  z: number;
}

/** Where a local point appears in the wearer's window. */
export function seenFrom(head: Head, p: vec3): Seen {
  const view = viewFrom(head, p);
  const ray = p.sub(head.eye);
  const z = Math.max(1, -ray.dot(view.toEye));
  return { u: ray.dot(view.right) / z, v: ray.dot(view.up) / z, z };
}

/** The local point seen at (u, v), `z` cm along the gaze. */
export function pointAt(head: Head, u: number, v: number, z: number): vec3 {
  const view = viewFrom(head, head.eye);
  const way = view.right.uniformScale(u).add(view.up.uniformScale(v)).sub(view.toEye);
  return head.eye.add(way.uniformScale(z));
}

/** The width a line of text takes, with a little to spare, cm. */
export function wordsWidth(text: string, cap: number): number {
  return Math.max(...text.split("\n").map((l) => widthOf(l, cap))) * 1.06;
}

/** Average width of a label's character in cap heights (as TetherTheme measured). */
export function widthOf(text: string, cap: number): number {
  return text.length * CHAR_WIDTH_PER_CAP * cap;
}

/** The cap height that holds `degrees` at `dist` cm, never under the smallest, cm. */
export function capAt(dist: number, degrees: number): number {
  return Math.max(MIN_CAP_CM, dist * Math.tan((degrees * Math.PI) / 180));
}

type Align = "left" | "center" | "right";

/**
 * The dark plate behind a floating readout: nearly opaque, drawn over whatever
 * the Lens has drawn there (the roof's paint, the figure, the grid).
 */
export function readoutPlate(base: Material): Material {
  return flatMaterial(base, new vec4(0.03, 0.045, 0.075, 0.93), true);
}

export class WorldLabel {
  readonly obj: SceneObject;
  private text: Text;
  private align: Align = "center";
  private color: vec4 | null = null;
  private backing: SceneObject | null = null;
  private backingKey = "";

  constructor(parent: SceneObject, name: string, order: number = ORDER.worldLabel) {
    this.obj = child(parent, name);
    this.text = makeText(this.obj, " ", { capCm: BASE_CAP, align: "center", order });
    // A shadow so the words hold against pale paint in the preview and on video; on the
    // additive display it is simply not drawn.
    const shadow = this.text.dropshadowSettings;
    shadow.enabled = true;
    shadow.fill.color = new vec4(0, 0, 0, 0.8);
    shadow.offset = new vec2(0.1, -0.1);
    this.obj.enabled = false;
  }

  set(content: string, color: vec4): void {
    if (this.text.text !== content) {
      this.text.text = content;
    }
    if (this.color !== color) {
      this.color = color;
      setTextColor(this.text, color);
    }
  }

  hide(): void {
    this.obj.enabled = false;
  }

  /**
   * A dark patch behind the words, or none (null): it takes the Lens's own
   * bright paint out from behind them, so they still read on it.
   */
  setBacking(material: Material | null): void {
    if (!material) {
      if (this.backing) this.backing.enabled = false;
      return;
    }
    if (!this.backing) this.backing = child(this.obj, "Backing");
    this.backing.enabled = true;
    const key = this.text.text + "|" + this.align;
    if (key === this.backingKey) {
      return;
    }
    this.backingKey = key;
    const { left, width, half } = this.extent();
    const pad = BASE_CAP * 0.35;
    const m = new LineMesh();
    m.addQuad(
      new vec3(left - pad, -half, -0.5),
      new vec3(left + width + pad, -half, -0.5),
      new vec3(left + width + pad, half, -0.5),
      new vec3(left - pad, half, -0.5),
    );
    showMesh(this.backing, m.build(), material).setRenderOrder(ORDER.worldLabel - 1);
  }

  /** The words' box in the label's own units: left edge, width and half height. */
  private extent(): { left: number; width: number; half: number } {
    const lines = this.text.text.split("\n");
    const width = Math.max(...lines.map((l) => widthOf(l, BASE_CAP)));
    const half = (lines.length * LINE_BOX_CAPS * BASE_CAP) / 2;
    const left = this.align === "left" ? 0 : this.align === "right" ? -width : -width / 2;
    return { left, width, half };
  }

  /** The corners of its words in the world while it shows, or null. */
  getCorners(): vec3[] | null {
    if (!this.obj.isEnabledInHierarchy) {
      return null;
    }
    const { left, width, half } = this.extent();
    const toWorld = this.obj.getTransform().getWorldTransform();
    return [
      new vec3(left, half, 0),
      new vec3(left + width, half, 0),
      new vec3(left + width, -half, 0),
      new vec3(left, -half, 0),
    ].map((p) => toWorld.multiplyPoint(p));
  }

  /** Shows the label with its aligned edge (or centre) at `at`, facing the eyes, `cap` cm tall. */
  place(at: vec3, view: View, cap: number, align: Align = "center"): void {
    if (align !== this.align) {
      this.align = align;
      const x0 = align === "center" ? -0.005 : align === "right" ? -0.01 : 0;
      this.text.horizontalAlignment =
        align === "center"
          ? HorizontalAlignment.Center
          : align === "right"
            ? HorizontalAlignment.Right
            : HorizontalAlignment.Left;
      this.text.layoutRect = Rect.create(x0, x0 + 0.01, -0.01, 0.01);
    }
    const t = this.obj.getTransform();
    t.setLocalPosition(at);
    t.setLocalRotation(quat.lookAt(view.toEye, view.up));
    const k = cap / BASE_CAP;
    t.setLocalScale(new vec3(k, k, k));
    this.obj.enabled = true;
  }
}

/** The corners (world) of each of these labels that is showing. */
export function outlinesOf(labels: readonly WorldLabel[]): vec3[][] {
  const out: vec3[][] = [];
  for (const l of labels) {
    const c = l.getCorners();
    if (c) out.push(c);
  }
  return out;
}
