/**
 * TetherWorldEdges: the bright outlines of the stand-in site. Plain class.
 *
 * Owns: one mesh of thin lines in one colour, cut into short lengths: the
 * edges of boxes and flat surfaces, and for round members (post, column) the
 * two silhouette lines as the eyes see them. On the additive display a grey
 * body washes out and a dark one vanishes; these lines are what makes each
 * structure recognisable. A length that would lie behind the interface is not
 * drawn, so a structure never has to dim as a whole; and nothing within arm's
 * reach of the eyes is drawn, nor wider than a thin angle, so a near piece (the
 * post's bracket) never turns into a bright bar across the view.
 * Inputs: parent, material, then lines in the parent's local cm; each frame
 * the eyes and what is behind the interface.
 * Must not: move or measure anything.
 */
import { SegmentSet, showMesh } from "./TetherGeom";
import { child } from "./TetherTheme";

/** Lines are cut into lengths of at most this, cm. */
const PIECE_CM = 22;
/** No line is drawn wider than this angle at the eyes, degrees. */
const MAX_DEG = 0.45;
/** Lengths nearer the eyes than this are not drawn, cm. */
const NEAR_CM = 75;

interface Piece {
  a: vec3;
  b: vec3;
  width: number;
  /** For a silhouette: how far off the member's axis it stands, cm, and to which side. */
  off: number;
  shown: boolean;
}

export class WorldEdges {
  private readonly obj: SceneObject;
  private readonly pieces: Piece[] = [];
  private set: SegmentSet | null = null;
  private eye: vec3 | null = null;

  constructor(
    parent: SceneObject,
    name: string,
    private readonly material: Material,
    private readonly order: number,
  ) {
    this.obj = child(parent, name);
  }

  /** A straight line from a to b, `width` cm across. */
  line(a: vec3, b: vec3, width: number): void {
    this.cut(a, b, width, 0);
  }

  /** A line through points, closed back to the first when asked. */
  path(points: readonly vec3[], width: number, closed: boolean = false): void {
    for (let i = 0; i + 1 < points.length; i++) {
      this.line(points[i], points[i + 1], width);
    }
    if (closed && points.length > 2) {
      this.line(points[points.length - 1], points[0], width);
    }
  }

  /** The twelve edges of an axis-aligned box given by any two opposite corners. */
  box(a: vec3, b: vec3, width: number): void {
    const x = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
    const y = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
    const z = [Math.min(a.z, b.z), Math.max(a.z, b.z)];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        this.line(new vec3(x[0], y[i], z[j]), new vec3(x[1], y[i], z[j]), width);
        this.line(new vec3(x[i], y[0], z[j]), new vec3(x[i], y[1], z[j]), width);
        this.line(new vec3(x[i], y[j], z[0]), new vec3(x[i], y[j], z[1]), width);
      }
    }
  }

  /** The two outlines of an upright round member from a to b, as the eyes see them. */
  silhouette(a: vec3, b: vec3, radius: number, width: number): void {
    this.cut(a, b, width, radius + width * 0.3);
    this.cut(a, b, width, -(radius + width * 0.3));
  }

  /** A ring round an upright axis. */
  ring(centre: vec3, radius: number, width: number, segments: number = 20): void {
    const at = (i: number): vec3 => {
      const t = (2 * Math.PI * i) / segments;
      return centre.add(new vec3(Math.cos(t) * radius, 0, Math.sin(t) * radius));
    };
    for (let i = 0; i < segments; i++) {
      this.line(at(i), at(i + 1), width);
    }
  }

  /** Makes the mesh; call once, after the last line. */
  build(): void {
    const set = new SegmentSet(this.pieces.length);
    this.set = set;
    showMesh(this.obj, set.getMesh(), this.material).setRenderOrder(this.order);
    this.pieces.forEach((p, i) => set.set(i, p.a, p.b, p.width));
    set.commit();
  }

  /** How strongly the lines show: 1 full. */
  setStrength(k: number): void {
    const c = this.material.mainPass.baseColor;
    this.material.mainPass.baseColor = new vec4(c.x, c.y, c.z, k);
  }

  /**
   * Hides the lengths behind the interface and turns the silhouettes to the
   * eyes.
   * @param eye the eyes, in the parent's local cm
   * @param hidden true for a length (its ends, local) that must not be drawn
   */
  update(eye: vec3, hidden: (a: vec3, b: vec3) => boolean): void {
    const set = this.set;
    if (!set || !this.obj.isEnabledInHierarchy) {
      return;
    }
    const moved = !this.eye || this.eye.distance(eye) > 1;
    if (moved) this.eye = eye;
    let dirty = false;
    this.pieces.forEach((p, i) => {
      let a = p.a;
      let b = p.b;
      if (p.off !== 0) {
        const to = p.a.sub(this.eye as vec3);
        const side = new vec3(-to.z, 0, to.x);
        const out = (side.length > 1e-3 ? side.normalize() : vec3.right()).uniformScale(p.off);
        a = a.add(out);
        b = b.add(out);
      }
      const middle = vec3.lerp(a, b, 0.5);
      const shown = middle.distance(this.eye as vec3) > NEAR_CM && !hidden(a, b);
      if (shown !== p.shown || moved) {
        p.shown = shown;
        const at = this.eye as vec3;
        const cap = (end: vec3): number =>
          Math.min(p.width, at.distance(end) * Math.tan((MAX_DEG * Math.PI) / 180));
        set.set(i, a, b, shown ? cap(a) : 0, shown ? cap(b) : 0);
        dirty = true;
      }
    });
    if (dirty) set.commit();
  }

  private cut(a: vec3, b: vec3, width: number, off: number): void {
    const n = Math.max(1, Math.ceil(a.distance(b) / PIECE_CM));
    for (let i = 0; i < n; i++) {
      this.pieces.push({
        a: vec3.lerp(a, b, i / n),
        b: vec3.lerp(a, b, (i + 1) / n),
        width,
        off,
        shown: true,
      });
    }
  }
}
