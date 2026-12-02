/**
 * TetherGhostBody: the full-size worker of the fall ghost. Plain module.
 *
 * Owns: two passes of the same figure (TetherFigure.ghostGeometry):
 * - see-through: no depth test, so the roof never hides it. A soft fill in
 *   the status colour, a white hard hat and a bright outline round the whole
 *   silhouette. Fill and outline
 *   use the stencil buffer to touch each pixel once, so overlapping limbs do
 *   not stack up, and the outline (the figure grown by a few cm) only shows
 *   where the fill did not draw.
 * - solid: depth tested, shaded in three tones of the status colour with a
 *   white hat and harness, so past the edge it reads as a body.
 * Must not: place or animate the figure; TetherLifeFigure does.
 */
import { LineMesh, showMesh } from "./TetherGeom";
import { ghostGeometry } from "./TetherFigure";
import { COLOR, ORDER, child, flatMaterial, withAlpha } from "./TetherTheme";

/** How far the outline stands out from the silhouette, cm. */
const OUTLINE_CM = 2.4;
/** The shading light, in the figure's frame (from above, a little to one side and behind). */
const LIGHT = new vec3(0.45, 0.8, -0.4).normalize();
/** Tone brightness: faces towards the light, side faces, faces away. */
const TONES = [1.0, 0.76, 0.54];

/** A material whose colour and fade are set together. */
export class Tinted {
  private color: vec4 = COLOR.ice;
  private fade = 1;

  constructor(
    readonly material: Material,
    private readonly alpha: number,
    private readonly shade: number,
    private readonly solid: boolean,
  ) {
    this.apply();
  }

  setColor(c: vec4): void {
    this.color = c;
    this.apply();
  }

  setFade(a: number): void {
    this.fade = a;
    this.apply();
  }

  private apply(): void {
    const c = this.color;
    const a = this.alpha * this.fade;
    const pass = this.material.mainPass;
    pass.baseColor = new vec4(c.r * this.shade, c.g * this.shade, c.b * this.shade, a);
    pass.blendMode = a < 0.999 ? BlendMode.Normal : BlendMode.Disabled;
    pass.depthWrite = this.solid && a >= 0.999;
  }
}

/** A see-through material: no depth test or write. */
export function seeThrough(
  base: Material,
  alpha: number,
  shade: number = 1,
  color: vec4 = COLOR.ice,
): Tinted {
  const t = new Tinted(flatMaterial(base, color, true), alpha, shade, false);
  t.setColor(color);
  return t;
}

/** A depth-tested material for the solid pass. */
export function depthSolid(base: Material, shade: number = 1, color: vec4 = COLOR.ice): Tinted {
  const m = flatMaterial(base, color);
  m.mainPass.depthTest = true;
  const t = new Tinted(m, 1, shade, true);
  t.setColor(color);
  return t;
}

/** Lets a material draw each pixel once per `ref`: it draws where the stencil is not `ref`, then marks it. */
export function oncePerPixel(m: Material, ref: number): void {
  const s = m.mainPass.stencilState;
  s.enabled = true;
  s.stencilCompareFunction = StencilFunction.NotEqual;
  s.referenceValue = ref;
  s.depthStencilPassOperation = StencilOperation.Replace;
}

export interface GhostBodyOptions {
  /** Draw the depth-tested pass too. */
  solid: boolean;
  fillAlpha: number;
  outlineAlpha: number;
  /** Stencil value for this figure (each figure needs its own). */
  stencil: number;
  /** Render order of the see-through fill; the other passes follow it. */
  order: number;
}

export class GhostBody {
  readonly root: SceneObject;
  /** D-ring position in the figure's own frame, cm. */
  readonly dRing: vec3;
  private toned: Tinted[] = [];
  private fixed: Tinted[] = [];

  constructor(parent: SceneObject, name: string, base: Material, opt: GhostBodyOptions) {
    this.root = child(parent, name);
    const shape = ghostGeometry(0);
    const grown = ghostGeometry(OUTLINE_CM);
    this.dRing = shape.dRing;
    const fill = new LineMesh();
    fill.append(shape.body);
    fill.append(shape.hat);
    const outline = new LineMesh();
    outline.append(grown.body);
    outline.append(grown.hat);
    const add = (n: string, m: LineMesh, t: Tinted, order: number, status: boolean): void => {
      if (m.isEmpty()) {
        return;
      }
      showMesh(child(this.root, n), m.build(), t.material).setRenderOrder(order);
      (status ? this.toned : this.fixed).push(t);
    };
    const holo = seeThrough(base, opt.fillAlpha);
    oncePerPixel(holo.material, opt.stencil);
    add("SeeThroughFill", fill, holo, opt.order, true);
    const edge = seeThrough(base, opt.outlineAlpha);
    oncePerPixel(edge.material, opt.stencil);
    add("SeeThroughOutline", outline, edge, opt.order + 1, true);
    if (!opt.solid) {
      return;
    }
    // A white hard hat seen through the roof too: from above it is what says "a worker".
    const white = seeThrough(base, 0.4, 1, COLOR.text);
    oncePerPixel(white.material, opt.stencil + 2);
    add("SeeThroughHat", shape.hat, white, opt.order + 2, false);
    const bands: [number, number][] = [
      [0.45, 2],
      [-0.15, 0.45],
      [-2, -0.15],
    ];
    bands.forEach(([lo, hi], i) => {
      const m = fill.filtered((n: vec3) => {
        const k = n.dot(LIGHT);
        return k > lo && k <= hi;
      });
      add("Solid" + i, m, depthSolid(base, TONES[i]), opt.order + 3, true);
    });
    add("SolidHarness", shape.harness, depthSolid(base, 1, COLOR.text), opt.order + 4, false);
    add("SolidBrim", shape.brim, depthSolid(base, 1, COLOR.text), opt.order + 4, false);
  }

  /** The status colour of the body (the hat's brim and the harness stay white). */
  setColor(c: vec4): void {
    this.toned.forEach((t) => t.setColor(withAlpha(c, 1)));
  }

  setFade(a: number): void {
    this.toned.concat(this.fixed).forEach((t) => t.setFade(a));
  }

  /** Stands the figure with its D-ring at `at` (parent-local cm), swung `tilt` radians about it. */
  hangAt(at: vec3, tilt: number): void {
    const rot = quat.angleAxis(tilt, vec3.forward());
    const t = this.root.getTransform();
    t.setLocalRotation(rot);
    t.setLocalPosition(at.sub(rot.multiplyVec3(this.dRing)));
  }
}

/** Render order of the first fall-ghost graphic: after the site and the zone, before the tether. */
export const GHOST_ORDER = ORDER.world;
