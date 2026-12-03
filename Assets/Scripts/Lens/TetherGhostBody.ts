/**
 * TetherGhostBody: the full-size worker of the fall ghost on screen. Plain
 * module.
 *
 * Owns: two passes of the same figure (TetherGhostFigure) in one posture:
 * - see-through: no depth test, so the roof never hides it. Drawn part by
 *   part from the farthest to the nearest as the roof sees it, each a soft
 *   fill with a bright outline (the part grown by a couple of cm, showing only
 *   where its own fill did not draw), so arms, legs and torso stay apart; then
 *   a muted steel harness with a brighter D-ring and a yellow hard hat, so it
 *   reads as a worker in a harness. The stencil buffer touches each pixel once per part.
 * - solid: depth tested, shaded in three tones of the status colour with the
 *   harness all round and the hat, so past the edge it reads as a body.
 * Must not: choose the posture or place the figure; TetherLifeFigure does.
 */
import { LineMesh, showMesh } from "./TetherGeom";
import { FigurePart, Stuff, figureParts, local, solidFigure } from "./TetherGhostFigure";
import { GhostPose, Joint, jointsOf } from "./TetherGhostPose";
import { COLOR, ORDER, child, flatMaterial, withAlpha } from "./TetherTheme";

/** How far a part's outline stands out from it, cm. */
const OUTLINE_CM = 1.7;
/** The shading light, in the figure's frame (from above, a little to one side and behind). */
const LIGHT = new vec3(0.45, 0.8, 0.4).normalize();
/** Tone brightness: faces towards the light, side faces, faces away. */
const TONES = [1.0, 0.76, 0.54];
/**
 * The harness webbing and the D-ring. White is the brightest thing an additive
 * display can draw, so the webbing is kept well under it and only the D-ring,
 * where the rope lands, stands out.
 */
const WEBBING = new vec4(0.47, 0.53, 0.62, 1);
const DRING = new vec4(0.8, 0.85, 0.92, 1);
/** Safety yellow, the hard hat in every state, and the light along its ridge. */
const HAT = new vec4(1, 0.86, 0.12, 1);
const HAT_LIGHT = new vec4(1, 0.96, 0.66, 1);
/** Render orders used before the first see-through part: the solid pass. */
const SOLID_ORDERS = 3;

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
  /** First stencil value; each see-through part takes the next. */
  stencil: number;
  /** Render order of the solid pass; the see-through parts follow it. */
  order: number;
}

export class GhostBody {
  readonly root: SceneObject;
  /** Render order just before the D-ring: a rope drawn there lands in the ring. */
  readonly ringOrder: number;
  private pose: GhostPose | null = null;
  private poseKey = "";
  private tints: { tint: Tinted; status: boolean }[] = [];
  private color: vec4 = COLOR.ice;
  private fade = 1;

  constructor(
    parent: SceneObject,
    name: string,
    private readonly base: Material,
    private readonly opt: GhostBodyOptions,
  ) {
    this.root = child(parent, name);
    this.ringOrder = opt.order + SOLID_ORDERS + 17;
  }

  /** The posture now drawn, or null before the first. */
  getPose(): GhostPose | null {
    return this.pose;
  }

  /** Draws the figure in a posture (meshes are rebuilt only when it changes). */
  setPose(pose: GhostPose): void {
    const key = pose.kind + " " + pose.drop.toFixed(1);
    this.pose = pose;
    if (key === this.poseKey) {
      return;
    }
    const first = this.poseKey === "";
    this.poseKey = key;
    const solid = solidFigure(pose);
    const bands: [number, number][] = [
      [0.45, 2],
      [-0.15, 0.45],
      [-2, -0.15],
    ];
    bands.forEach(([lo, hi], i) => {
      const m = solid.body.filtered((n: vec3) => {
        const k = n.dot(LIGHT);
        return k > lo && k <= hi;
      });
      this.draw("Solid" + i, m, first, () => this.solidTint(TONES[i], true), this.opt.order);
    });
    this.draw(
      "SolidStraps",
      solid.strap,
      first,
      () => this.solidTint(1, false, WEBBING),
      this.opt.order + 1,
    );
    this.draw(
      "SolidHat",
      solid.hat,
      first,
      () => this.solidTint(0.92, false, HAT),
      this.opt.order + 2,
    );
    figureParts(pose, OUTLINE_CM).forEach((p, i) => this.drawPart(p, i, first));
    this.paint();
  }

  /** The status colour of the body (the harness and the hat keep theirs). */
  setColor(c: vec4): void {
    this.color = withAlpha(c, 1);
    this.paint();
  }

  setFade(a: number): void {
    this.fade = a;
    this.tints.forEach((t) => t.tint.setFade(a));
  }

  /** Stands the figure with its D-ring at `at` (parent-local cm), swung `tilt` radians about it. */
  hangAt(at: vec3, tilt: number): void {
    const t = this.root.getTransform();
    t.setLocalRotation(quat.angleAxis(tilt, vec3.forward()));
    t.setLocalPosition(at);
  }

  /** The joints where the figure is now, parent-local cm. */
  points(): vec3[] {
    return this.pose ? jointsOf(this.pose).map((j) => this.placed(local(j))) : [];
  }

  /**
   * The figure in pieces (hatted head, torso, each half limb) where it is now:
   * the joints of each, parent-local cm, and how far it reaches round them.
   */
  pieces(): { points: vec3[]; reach: number }[] {
    const p = this.pose;
    if (!p) {
      return [];
    }
    const at = (j: Joint[]): vec3[] => j.map((q) => this.placed(local(q)));
    const out = [
      { points: [this.placed(local(p.head).add(new vec3(0, 5, 0)))], reach: 16 },
      { points: at([p.neck, p.shoulders[0], p.shoulders[1], p.hips[0], p.hips[1]]), reach: 6 },
    ];
    // Each limb in short lengths, so a slanting one does not claim the empty corners round it.
    const limb = (a: Joint, b: Joint, reach: number): void => {
      const [from, to] = at([a, b]);
      for (let k = 0; k < 3; k++) {
        out.push({ points: [vec3.lerp(from, to, k / 3), vec3.lerp(from, to, (k + 1) / 3)], reach });
      }
    };
    for (let i = 0; i < 2; i++) {
      limb(p.shoulders[i], p.elbows[i], 5);
      limb(p.elbows[i], p.hands[i], 4);
      limb(p.hips[i], p.knees[i], 7);
      limb(p.knees[i], p.toes[i], 5);
    }
    return out;
  }

  private placed(p: vec3): vec3 {
    const t = this.root.getTransform();
    return t.getLocalPosition().add(t.getLocalRotation().multiplyVec3(p));
  }

  private drawPart(p: FigurePart, i: number, first: boolean): void {
    const order = this.opt.order + SOLID_ORDERS + i * 2;
    const ref = this.opt.stencil + i;
    const make = (alpha: number, stuff: Stuff) => (): Tinted => {
      const t = seeThrough(this.base, alpha, stuff === "brim" ? 0.9 : 1, colorOf(stuff));
      oncePerPixel(t.material, ref);
      this.tints.push({ tint: t, status: stuff === "body" });
      return t;
    };
    this.draw(p.name, p.mesh, first, make(p.alpha, p.stuff), order);
    if (p.outline) {
      this.draw(p.name + "Outline", p.outline, first, make(0.95, p.stuff), order + 1);
    }
  }

  private solidTint(shade: number, status: boolean, color: vec4 = COLOR.ice): Tinted {
    const t = depthSolid(this.base, shade, color);
    this.tints.push({ tint: t, status });
    return t;
  }

  /** Puts a mesh on the named child, making its material the first time. */
  private draw(
    name: string,
    mesh: LineMesh,
    first: boolean,
    tint: () => Tinted,
    order: number,
  ): void {
    const obj = child(this.root, name);
    if (first) {
      showMesh(obj, mesh.build(), tint().material).setRenderOrder(order);
    } else {
      const rmv = obj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = mesh.build();
    }
  }

  private paint(): void {
    this.tints.forEach((t) => {
      if (t.status) t.tint.setColor(this.color);
      t.tint.setFade(this.fade);
    });
  }
}

function colorOf(stuff: Stuff): vec4 {
  if (stuff === "strap") return WEBBING;
  if (stuff === "ring") return DRING;
  if (stuff === "ridge") return HAT_LIGHT;
  return stuff === "body" ? COLOR.ice : HAT;
}

/** Render order of the first fall-ghost graphic: after the site and the zone, before the tether. */
export const GHOST_ORDER = ORDER.world;
