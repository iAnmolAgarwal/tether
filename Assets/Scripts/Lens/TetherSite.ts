/**
 * TetherSite: the stand-in site, built as the flat roof of a building with a
 * terrace 3.0 m below its fall edge.
 *
 * Owns: the roof surface (paving with seams), a yellow safety stripe along
 * the fall edge, a low kerb round the other three sides, the terrace 3.0 m
 * down that projects out under the fall edge (with the collider Measure
 * hits), the painted steel mast (amber shell while it is the swing hazard),
 * the post, the gantry frame whose front rail is the overhead beam, a few
 * props for scale (pallet with boxes on the terrace, a short guardrail away
 * from the work spot), a low "Stand-in site" plaque on the right-hand kerb,
 * and the three anchor rings (tool graphics, 8 cm, the chosen one lit and
 * larger, the others faint once one is chosen) each with a small
 * world label on a dark plate (the anchor's name from Core) that shows while
 * that ring is in view, square on to the eyes beside the ring. Every upright
 * part (gantry, post, mast, kerb, guardrail, props) dims while any part of it
 * stands behind the interface, so nothing bright pokes out beside a card.
 *
 * In the editor the site stands on the preview scene's own building
 * (`EDITOR_ROOF` in TetherSiteMap): the roof lies on that building's flat
 * black top, its real facade is the wall below the fall edge, and the street
 * is far below beyond the terrace. No walls are drawn.
 *
 * Separation rule: the WORLD is solid, matte and muted painted steel and
 * concrete (the post is a 6 cm tube; nothing in the world is in the tool's
 * colours); the TOOL is thin bright lines in ice, amber and mint. The preview
 * adds the Lens to its scene, so the terrace, which is seen over the lit
 * street, is a mid tone that reads as solid without washing out the tool. Solid surfaces write depth, so tool
 * graphics genuinely behind them (the life-size figure below the roof) are
 * hidden; the HUD draws as an overlay and is never hidden.
 *
 * Everything the maths depends on (edge, drop, column, post, beam, anchor
 * positions) is built at exact size from Core/DemoSite and the core's default
 * deck height. All stand-in geometry sits under `structureHost` (StandInSite),
 * so it can be switched off for a real device.
 * Must not: evaluate anything, or move with the wearer.
 */
import {
  ANCHOR_NAMES,
  DEMO_ANCHOR_HEIGHTS,
  DEMO_COLUMN_CENTRE,
  DEMO_COLUMN_RADIUS,
  DemoAnchor,
  defaultSettings,
  demoAnchor,
  vec2,
} from "../Core/index";
import { EDITOR_ROOF, deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh } from "./TetherGeom";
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

/** Matte, mid-tone, slightly desaturated world colours. */
function rgb(r: number, g: number, b: number): vec4 {
  return new vec4(r / 255, g / 255, b / 255, 1);
}
const WORLD = {
  deck: rgb(150, 156, 162),
  seam: rgb(118, 124, 130),
  stripe: rgb(214, 182, 64),
  concrete: rgb(152, 148, 140),
  /** The terrace: a mid tone, solid over the lit street, that the Measure reticle and the hat read against. */
  terrace: rgb(132, 136, 142),
  terraceSeam: rgb(100, 104, 110),
  /** A pale lip round the terrace's three open edges, so its outline is crisp over the street. */
  terraceEdge: rgb(200, 202, 206),
  /** The gantry and the guardrail: light enough that the additive display draws them solid. */
  paint: rgb(158, 168, 182),
  steel: rgb(132, 128, 122),
  /** The column and the post: lighter, so on the additive display they read as solid, still muted. */
  columnPaint: rgb(172, 180, 192),
  postSteel: rgb(178, 174, 166),
  rail: rgb(224, 190, 84),
  wood: rgb(140, 116, 86),
  cardboard: rgb(158, 132, 96),
};

/** The "Stand-in site" plaque: its text cap height and half its plate's width and height, cm. */
const SIGN_TEXT = "Stand-in site";
const SIGN_CAP = 5;
const SIGN_HALF_W = (SIGN_TEXT.length * SIGN_CAP * 0.73) / 2 + 6;
const SIGN_HALF_H = SIGN_CAP * 1.2;

/** World label text cap height at scale 1, cm (the label object is scaled to hold its angle). */
const LABEL_CAP = 2;
/** Half the height of a label at scale 1, cm. */
const LABEL_HALF_HEIGHT = LABEL_CAP * 1.1;
/** How far the drawn roof surfaces sit above the building's own roof, m (paint only). */
const DECK_LIFT_M = 0.015;
/** How far the drawn roof surface carries on past the kerbs, m (covers the scene's black roof). */
const DECK_APRON_M = 1.5;
/** Brightness of a stand-in piece while part of it is behind the interface. */
const DIMMED = 0.15;
/** Anchor ring alpha: every option during set-up, the chosen one, the others once one is chosen. */
const RING_OPTION = 0.6;
/** An anchor ring's radius and band width, cm (8 cm across). */
const RING_RADIUS_CM = 4;
const RING_WIDTH_CM = 0.9;
const RING_CHOSEN = 1;
const RING_UNCHOSEN = 0.15;
/** The post's ring: this far towards the wearer from the anchor point, on the bracket's line, m. */
const POST_RING_Y = 0.03;

/** A stand-in piece that dims behind the interface: where to test it, and its materials. */
interface Dimmable {
  samples: vec3[];
  materials: { material: Material; base: vec4 }[];
  level: number;
}

@component
export class TetherSite extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherSite – stand-in roof, terrace, mast, gantry, anchors</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material for tool graphics on the site (anchor rings, hazard shell)")
  unlitMaterial: Material;

  @input
  @hint("Lit material cloned and tinted for the solid stand-in surfaces")
  litMaterial: Material;

  @input
  @hint("StandInSite: root of all stand-in geometry (switch off for a real device)")
  structureHost: SceneObject;

  @input
  @hint("Child host for the three anchor rings (tool graphics, not stand-in)")
  anchorsHost: SceneObject;

  @input
  @hint("Child host (under StandInSite) for the terrace and its collider")
  floorHost: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Drawn extents (display only, metres)")
  @input
  @widget(new SliderWidget(1, 6, 0.5))
  @hint("Deck to the left of the work spot, metres")
  deckLeftM: number = 3.0;

  @input
  @widget(new SliderWidget(1, 6, 0.5))
  @hint("Deck to the right of the work spot, metres")
  deckRightM: number = 3.5;

  @input
  @widget(new SliderWidget(1, 8, 0.5))
  @hint("Deck back from the edge, metres")
  deckDepthM: number = 4.0;

  @input
  @widget(new SliderWidget(2, 12, 0.5))
  @hint("Terrace out from the fall edge, metres")
  floorOutM: number = 4.0;

  @input
  @widget(new SliderWidget(0.3, 1.2, 0.05))
  @hint("Brightness of the solid stand-in surfaces (lower it rather than brightening the tool)")
  worldBrightness: number = 0.85;

  @input
  @hint("Show the props that give scale (pallet, guardrail)")
  showProps: boolean = true;
  @ui.group_end
  private floorCollider: ColliderComponent | null = null;
  private deckCollider: ColliderComponent | null = null;
  private columnHighlight: SceneObject | null = null;
  private rings: Map<DemoAnchor, Material> = new Map();
  private ringObjs: Map<DemoAnchor, SceneObject> = new Map();
  private ringLabels: Map<DemoAnchor, Text> = new Map();
  private dimmables: Dimmable[] = [];
  private ringCentres: Map<DemoAnchor, vec3> = new Map();
  /** Offsets from each ring's centre to points round its outer rim (local, unscaled). */
  private ringRims: Map<DemoAnchor, vec3[]> = new Map();
  private chosen: DemoAnchor | null = null;
  private mats: Map<string, Material> = new Map();
  private built = false;

  onAwake(): void {
    this.build();
  }

  getFloorCollider(): ColliderComponent | null {
    this.build();
    return this.floorCollider;
  }

  getDeckCollider(): ColliderComponent | null {
    this.build();
    return this.deckCollider;
  }

  setColumnHighlight(on: boolean): void {
    this.build();
    if (this.columnHighlight) {
      this.columnHighlight.enabled = on;
    }
  }

  /** Lights the chosen anchor ring fully and a little larger; the others dim right down. */
  setChosenAnchor(which: DemoAnchor | null): void {
    this.build();
    this.chosen = which;
    if (this.postArm) {
      this.postArm.enabled = which === "POST";
    }
    this.rings.forEach((m, a) => {
      m.mainPass.baseColor = withAlpha(COLOR.ice, this.ringAlpha(a));
      const o = this.ringObjs.get(a);
      if (o) {
        const k = a === which ? 1.15 : 1;
        o.getTransform().setLocalScale(new vec3(k, k, k));
      }
    });
  }

  /**
   * Shows each ring's label while that ring is in view (within `halfAngleDeg`
   * of where the head points and nearer than `rangeM`), turned to face the
   * head. Called every frame with the head's world position and forward.
   */
  updateLabels(
    eye: vec3,
    forward: vec3,
    halfAngleDeg: number = 18,
    rangeM: number = 6,
    blocked: ((world: vec3) => boolean) | null = null,
    showLabels: boolean = true,
  ): void {
    if (!this.built) {
      return;
    }
    const cosLimit = Math.cos((halfAngleDeg * Math.PI) / 180);
    // Near-field comfort: a ring closer than about 45 cm to the eye fades out, so a ring at
    // shoulder height never fills the view when the wearer steps up to it.
    this.rings.forEach((m, a) => {
      const centre = this.ringCentres.get(a);
      if (!centre) {
        return;
      }
      const toWorld = this.sceneObject.getTransform().getWorldTransform();
      const world = toWorld.multiplyPoint(centre);
      const near = Math.max(0, Math.min(1, (world.distance(eye) - 25) / 20));
      // Behind the interface (or within its margin) a ring is hidden, so nothing shows through
      // or cuts across a card, the model or the console (tested at its centre and round its rim).
      const rim = this.ringRims.get(a);
      const o = this.ringObjs.get(a);
      const k = o ? o.getTransform().getLocalScale().x : 1;
      const samples = rim
        ? rim.map((d) => toWorld.multiplyPoint(centre.add(d.uniformScale(k))))
        : [];
      const behind = blocked && [world].concat(samples).some((p) => blocked(p)) ? 0 : 1;
      const alpha = this.ringAlpha(a) * near * behind;
      m.mainPass.baseColor = withAlpha(COLOR.ice, alpha);
      this.ringShown.set(a, alpha > 0.01);
    });
    this.ringLabels.forEach((t, a) => {
      const centre = this.ringCentres.get(a);
      const obj = t.getSceneObject();
      if (!centre) {
        obj.enabled = false;
        return;
      }
      const world = this.sceneObject.getTransform().getWorldTransform().multiplyPoint(centre);
      const to = world.sub(eye);
      const d = to.length;
      // Labels name the options while they are being chosen (set-up); afterwards the rings speak
      // for themselves, so no label lies on the deck or the stripe when looking over the edge.
      // A label never names a ring that is hidden (behind the interface or too near the eyes).
      const inView =
        showLabels &&
        this.ringShown.get(a) === true &&
        d > 45 &&
        d < rangeM * 100 &&
        to.normalize().dot(forward) > cosLimit;
      obj.enabled = inView;
      if (!inView) {
        return;
      }
      // Beside the ring, facing the head: to its right; else starting at the ring's centre just
      // above or below it (so it runs away from the post's bracket on the left); else to its left.
      // A spot is blocked when behind the interface or cut by the window's edge.
      const toEye = eye.sub(world).normalize();
      const flat = new vec3(toEye.x, 0, toEye.z);
      const facing = flat.length > 1e-3 ? flat.normalize() : vec3.forward();
      const rightOf = vec3.up().cross(facing).normalize();
      const tr = obj.getTransform();
      // About 0.75 degrees tall wherever the ring is (d is in cm).
      const scale = Math.max(0.6, d * 0.013) / LABEL_CAP;
      const width = t.text.length * LABEL_CAP * CHAR_WIDTH_PER_CAP * scale;
      const gap = 5 + d * 0.02;
      const above = new vec3(0, LABEL_HALF_HEIGHT * scale + 5, 0);
      // The post's label is centred above its ring (its bracket runs off to the side); near the
      // window's edge it slides along, still above the ring.
      const centredAbove = world.add(above).add(rightOf.uniformScale(-width / 2));
      const starts =
        a === "POST"
          ? [centredAbove, world.add(above).add(rightOf.uniformScale(-width)), world.add(above)]
          : [
              world.add(rightOf.uniformScale(gap)),
              world.add(above),
              world.sub(above),
              world.add(rightOf.uniformScale(-gap - width)),
            ];
      const at = starts.find(
        (p) => !blocked || !(blocked(p) || blocked(p.add(rightOf.uniformScale(width)))),
      );
      if (!at) {
        obj.enabled = false;
        return;
      }
      tr.setWorldPosition(at);
      // Square on to the eyes, so a label at the feet or overhead is not seen edge-on: its
      // top leans away from the wearer on the deck, and back over their head on the beam.
      const steep = toEye.y;
      const top = vec3
        .up()
        .uniformScale(1 - Math.abs(steep))
        .add(facing.uniformScale(-steep));
      tr.setWorldRotation(quat.lookAt(toEye, top.normalize()));
      tr.setWorldScale(new vec3(scale, scale, scale));
      const lit = a === this.chosen || a === this.hovered;
      setTextColor(t, lit ? COLOR.ice : COLOR.text, lit ? 1 : 0.8);
    });
  }

  /**
   * Dims the beam, the post and the column while any part of them stands
   * behind the interface (`blocked` tests a world point), and brings them back
   * when clear. Called every frame.
   */
  dimBehind(blocked: (world: vec3) => boolean): void {
    const toWorld = this.sceneObject.getTransform().getWorldTransform();
    const step = Math.min(1, getDeltaTime() * 6);
    for (const d of this.dimmables) {
      const target = d.samples.some((p) => blocked(toWorld.multiplyPoint(p))) ? DIMMED : 1;
      if (Math.abs(target - d.level) < 1e-3) {
        continue;
      }
      d.level += (target - d.level) * step;
      for (const m of d.materials) {
        const c = m.base.uniformScale(d.level);
        m.material.mainPass.baseColor = new vec4(c.x, c.y, c.z, 1);
        // A dimmed piece is a ghost: it must not cut a notch out of a ring drawn after it.
        m.material.mainPass.depthWrite = d.level > 0.95;
      }
    }
  }

  /** Registers a solid built with `solid(…, key, …)` as dimmable, tested at `samples` (local). */
  private dimmable(key: string, samples: vec3[]): void {
    const materials = [key, key + "Dark"]
      .map((k) => this.mats.get(k))
      .filter((m): m is Material => m !== undefined)
      .map((material) => ({ material, base: material.mainPass.baseColor }));
    this.dimmables.push({ samples, materials, level: 1 });
  }

  /**
   * Points every 15 cm from `a` to `b` (local): close enough together that a
   * piece half a metre from the eyes cannot slip between them behind a card.
   */
  private along(a: vec3, b: vec3): vec3[] {
    const n = Math.max(1, Math.ceil(a.distance(b) / 15));
    const out: vec3[] = [];
    for (let i = 0; i <= n; i++) {
      out.push(a.add(b.sub(a).uniformScale(i / n)));
    }
    return out;
  }

  /** The drawn deck slab on the core's deck plane, metres (the scene's edge test uses it). */
  getDeckRect(): { minX: number; maxX: number; minY: number; maxY: number } {
    return { minX: -this.deckLeftM, maxX: this.deckRightM, minY: 0, maxY: this.deckDepthM };
  }

  /**
   * Lights the ring whose anchor button the wearer is hovering or targeting
   * (null: none), so the button and its ring in the world read as one.
   */
  setHoveredAnchor(which: DemoAnchor | null): void {
    this.hovered = which;
  }

  private hovered: DemoAnchor | null = null;

  /** A ring's alpha: full while its button is targeted; options while none is chosen; then the chosen one bright, the rest faint. */
  private ringAlpha(a: DemoAnchor): number {
    if (a === this.hovered) {
      return RING_CHOSEN;
    }
    if (this.chosen === null) {
      return RING_OPTION;
    }
    return a === this.chosen ? RING_CHOSEN : RING_UNCHOSEN;
  }

  /** A ring's world label: the anchor's name, left-aligned from the object's origin (no plate). */
  private ringLabel(which: DemoAnchor): Text {
    const name = ANCHOR_NAMES[which];
    const obj = child(this.anchorsHost, "RingLabel" + which);
    const t = makeText(obj, name, { capCm: LABEL_CAP, align: "left", order: ORDER.worldLabel });
    obj.enabled = false;
    return t;
  }

  /** The corners (world) of every label and the stand-in badge now showing, so cues keep off them. */
  getLabelOutlines(): vec3[][] {
    const out: vec3[][] = [];
    const box = (at: vec3, right: vec3, up: vec3, x0: number, x1: number, h: number): void => {
      const a = at.add(right.uniformScale(x0));
      const b = at.add(right.uniformScale(x1));
      const v = up.uniformScale(h);
      out.push([a.add(v), b.add(v), b.sub(v), a.sub(v)]);
    };
    this.ringLabels.forEach((t) => {
      const obj = t.getSceneObject();
      if (!obj.isEnabledInHierarchy) return;
      const tr = obj.getTransform();
      const k = tr.getWorldScale().x;
      const width = t.text.length * LABEL_CAP * CHAR_WIDTH_PER_CAP * k;
      box(tr.getWorldPosition(), tr.right, tr.up, 0, width, LABEL_HALF_HEIGHT * k);
    });
    const b = this.badge;
    if (b && b.isEnabledInHierarchy) {
      const tr = b.getTransform();
      box(tr.getWorldPosition(), tr.right, tr.up, -SIGN_HALF_W, SIGN_HALF_W, SIGN_HALF_H);
    }
    return out;
  }

  /** Hides the stand-in badge while it would sit behind the interface (no text over text). */
  setBadgeBlocked(blocked: (world: vec3) => boolean): void {
    const b = this.badge;
    if (!b) {
      return;
    }
    const at = b.getTransform().getWorldPosition();
    const half = b.getTransform().right.uniformScale(SIGN_HALF_W);
    const up = b.getTransform().up.uniformScale(SIGN_HALF_H);
    const hidden =
      blocked(at) ||
      blocked(at.add(half).add(up)) ||
      blocked(at.sub(half).add(up)) ||
      blocked(at.add(half).sub(up)) ||
      blocked(at.sub(half).sub(up));
    if (b.enabled === hidden) {
      b.enabled = !hidden;
    }
  }

  private badge: SceneObject | null = null;
  private postArm: SceneObject | null = null;
  /** Whether each ring drew this frame (a hidden ring's label hides too). */
  private ringShown = new Map<DemoAnchor, boolean>();

  /** The guardrail's box, this object's local cm (min and max may be in any order per axis). */
  private guardrailBox: { min: vec3; max: vec3 } | null = null;

  /**
   * True when the line of sight from `eye` through `p` (world) meets the
   * guardrail, so a cue drawn at `p` would sit on its yellow band.
   */
  coversGuardrail(eye: vec3, p: vec3): boolean {
    const b = this.guardrailBox;
    if (!b) {
      return false;
    }
    const inv = this.sceneObject.getTransform().getInvertedWorldTransform();
    const o = inv.multiplyPoint(eye);
    const d = inv.multiplyPoint(p).sub(o);
    let near = 0;
    let far = Number.MAX_VALUE;
    for (const k of ["x", "y", "z"] as const) {
      const lo = Math.min(b.min[k], b.max[k]);
      const hi = Math.max(b.min[k], b.max[k]);
      if (Math.abs(d[k]) < 1e-6) {
        if (o[k] < lo || o[k] > hi) {
          return false;
        }
        continue;
      }
      const t0 = (lo - o[k]) / d[k];
      const t1 = (hi - o[k]) / d[k];
      near = Math.max(near, Math.min(t0, t1));
      far = Math.min(far, Math.max(t0, t1));
      if (near > far) {
        return false;
      }
    }
    return true;
  }

  getStandInDeckHeightM(): number {
    return defaultSettings().deckHeight;
  }

  getAnchorLocal(which: DemoAnchor): vec3 {
    const a = demoAnchor(which);
    return deckToLocal(a.position, a.height);
  }

  // ---- building ----

  /** Flat, matte material for a stand-in surface (lit materials render too dark to see in the preview). */
  private lit(key: string, c: vec4): Material {
    const found = this.mats.get(key);
    if (found) {
      return found;
    }
    const b = this.worldBrightness;
    const m = flatMaterial(this.unlitMaterial, new vec4(c.r * b, c.g * b, c.b * b, 1));
    this.mats.set(key, m);
    return m;
  }

  /**
   * Builds a solid twice: faces pointing up in the colour, side and lower
   * faces 25% darker, so the form reads without scene lighting.
   */
  /** A solid in two tones: faces pointing up in the colour, side and lower faces 28% darker. */
  private solid(
    parent: SceneObject,
    name: string,
    m: LineMesh,
    key: string,
    color: vec4,
  ): SceneObject {
    const o = child(parent, name);
    const tops = m.filtered((n: vec3) => Math.abs(n.y) > 0.5);
    const sides = m.filtered((n: vec3) => Math.abs(n.y) <= 0.5);
    if (!tops.isEmpty()) {
      showMesh(o, tops.build(), this.lit(key, color)).setRenderOrder(ORDER.site);
    }
    if (!sides.isEmpty()) {
      const dark = new vec4(color.r * 0.72, color.g * 0.72, color.b * 0.72, 1);
      showMesh(
        child(o, name + "Sides"),
        sides.build(),
        this.lit(key + "Dark", dark),
      ).setRenderOrder(ORDER.site);
    }
    return o;
  }

  /** A flat surface drawn one-sided: seen from above, not from below. */
  private fromAbove(
    parent: SceneObject,
    name: string,
    m: LineMesh,
    key: string,
    color: vec4,
  ): void {
    const material = this.lit(key, color);
    material.mainPass.twoSided = false;
    showMesh(child(parent, name), m.build(), material).setRenderOrder(ORDER.site);
  }

  private box(m: LineMesh, a: vec3, b: vec3): void {
    m.addBox(
      new vec3(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z)),
      new vec3(Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z)),
    );
  }

  private build(): void {
    if (this.built) {
      return;
    }
    this.built = true;
    if (
      !this.unlitMaterial ||
      !this.litMaterial ||
      !this.structureHost ||
      !this.anchorsHost ||
      !this.floorHost
    ) {
      print("TetherSite: missing material or host inputs; stand-in not drawn.");
      return;
    }
    const drop = defaultSettings().deckHeight;
    const L = -this.deckLeftM;
    const R = this.deckRightM;
    const D = this.deckDepthM;
    const F = -this.floorOutM;
    const P = (x: number, y: number, h: number = 0): vec3 => deckToLocal(vec2(x, y), h);
    const up = vec3.up();
    const S = this.structureHost;

    // Roof surface with seams every 0.5 m and a yellow stripe at the fall edge. They lie on the
    // building's own roof, so they are drawn one-sided: from the street they must not show
    // through the building below. Only the stripe's 30 cm face down the wall is seen from outside.
    // The drawn surfaces sit DECK_LIFT_M above the building's black roof, so its faces never
    // fight them for depth (the black slices and blotches), and the same surface carries on
    // past the kerbs as an apron, so the scene's black roof does not show round the site. The
    // fall edge and every number stay where they are; only the paint is lifted.
    const lift = DECK_LIFT_M;
    const deck = new LineMesh();
    deck.addQuad(P(L, D, lift), P(R, D, lift), P(R, 0.15, lift), P(L, 0.15, lift));
    const A = DECK_APRON_M;
    deck.addQuad(
      P(L - A, D + A, lift),
      P(L - 0.2, D + A, lift),
      P(L - 0.2, 0, lift),
      P(L - A, 0, lift),
    );
    deck.addQuad(
      P(R + 0.2, D + A, lift),
      P(R + A, D + A, lift),
      P(R + A, 0, lift),
      P(R + 0.2, 0, lift),
    );
    deck.addQuad(
      P(L - 0.2, D + A, lift),
      P(R + 0.2, D + A, lift),
      P(R + 0.2, D + 0.2, lift),
      P(L - 0.2, D + 0.2, lift),
    );
    this.fromAbove(S, "DeckSlab", deck, "deck", WORLD.deck);
    const seams = new LineMesh();
    for (let x = Math.ceil(L * 2) / 2; x <= R; x += 0.5) {
      seams.addFlatRibbon([P(x, 0.17, lift + 0.003), P(x, D, lift + 0.003)], 0.8, up, false);
    }
    for (let y = 0.65; y <= D; y += 0.5) {
      seams.addFlatRibbon([P(L, y, lift + 0.003), P(R, y, lift + 0.003)], 0.8, up, false);
    }
    this.fromAbove(S, "DeckSeams", seams, "seam", WORLD.seam);
    const stripe = new LineMesh();
    stripe.addQuad(
      P(L, 0.15, lift + 0.002),
      P(R, 0.15, lift + 0.002),
      P(R, 0, lift + 0.002),
      P(L, 0, lift + 0.002),
    );
    this.fromAbove(S, "EdgeStripe", stripe, "stripe", WORLD.stripe);
    const fascia = new LineMesh();
    fascia.addQuad(P(L, 0, -0.3), P(R, 0, -0.3), P(R, 0, lift), P(L, 0, lift));
    this.solid(S, "EdgeFascia", fascia, "stripe", WORLD.stripe);
    // A low kerb round the back and the two sides, outside the walked roof; none on the fall edge.
    const kerb = new LineMesh();
    this.box(kerb, P(L - 0.2, 0, 0), P(L, D + 0.2, 0.3));
    this.box(kerb, P(R, 0, 0), P(R + 0.2, D + 0.2, 0.3));
    this.box(kerb, P(L, D, 0), P(R, D + 0.2, 0.3));
    this.solid(S, "RoofKerb", kerb, "concrete", WORLD.concrete);
    this.dimmable(
      "concrete",
      this.along(P(L - 0.1, 0, 0.3), P(L - 0.1, D + 0.1, 0.3))
        .concat(this.along(P(R + 0.1, 0, 0.3), P(R + 0.1, D + 0.1, 0.3)))
        .concat(this.along(P(L, D + 0.1, 0.3), P(R, D + 0.1, 0.3))),
    );

    // Terrace: a setback roof 3.0 m down, projecting out under the fall edge.
    const TL = L - 0.4;
    const TR = R + 0.4;
    const floor = new LineMesh();
    this.box(floor, P(TL, F, -drop - 0.25), P(TR, 0, -drop));
    this.solid(this.floorHost, "Terrace", floor, "terrace", WORLD.terrace);
    const joints = new LineMesh();
    for (let x = Math.ceil(TL); x <= TR; x += 2) {
      joints.addFlatRibbon([P(x, F, -drop + 0.003), P(x, 0, -drop + 0.003)], 1, up, false);
    }
    for (let y = Math.ceil(F) + 1; y < 0; y += 2) {
      joints.addFlatRibbon([P(TL, y, -drop + 0.003), P(TR, y, -drop + 0.003)], 1, up, false);
    }
    this.solid(this.floorHost, "TerraceJoints", joints, "terraceSeam", WORLD.terraceSeam);
    const lip = new LineMesh();
    this.box(lip, P(TL, F, -drop - 0.25), P(TR, F + 0.05, -drop + 0.01));
    this.box(lip, P(TL, F, -drop - 0.25), P(TL + 0.05, 0, -drop + 0.01));
    this.box(lip, P(TR - 0.05, F, -drop - 0.25), P(TR, 0, -drop + 0.01));
    this.solid(this.floorHost, "TerraceEdge", lip, "terraceEdge", WORLD.terraceEdge);

    // Column: a painted steel mast, 30 cm across, from the terrace up to carry the gantry.
    const c = DEMO_COLUMN_CENTRE;
    const r = DEMO_COLUMN_RADIUS;
    const cc = P(c, 0);
    const colTop = DEMO_ANCHOR_HEIGHTS.BEAM;
    const col = new LineMesh();
    col.addCylinder(cc.x, cc.z, -drop * 100, colTop * 100, r * 100, 20);
    this.solid(S, "Column", col, "columnPaint", WORLD.columnPaint);
    // Tested down its middle and both sides: it is 30 cm across.
    this.dimmable(
      "columnPaint",
      this.along(P(c, 0, -drop), P(c, 0, colTop))
        .concat(this.along(P(c - r, 0, -drop), P(c - r, 0, colTop)))
        .concat(this.along(P(c + r, 0, -drop), P(c + r, 0, colTop))),
    );
    this.columnHighlight = child(S, "ColumnHazardHighlight");
    const hiFill = new LineMesh();
    hiFill.addCylinder(cc.x, cc.z, -drop * 100, colTop * 100, r * 100 + 1, 20);
    showMesh(
      child(this.columnHighlight, "Fill"),
      hiFill.build(),
      flatMaterial(this.unlitMaterial, withAlpha(COLOR.amber, 0.2)),
    ).setRenderOrder(ORDER.world);
    const hiEdges = new LineMesh();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const ex = cc.x + Math.cos(a) * (r * 100 + 1.5);
      const ez = cc.z + Math.sin(a) * (r * 100 + 1.5);
      hiEdges.addSegment(new vec3(ex, -drop * 100, ez), new vec3(ex, colTop * 100, ez), 1.2);
    }
    hiEdges.addRing(new vec3(cc.x, colTop * 100, cc.z), up, r * 100 + 1.5, 1.2, 24);
    hiEdges.addRing(new vec3(cc.x, 1, cc.z), up, r * 100 + 1.5, 1.2, 24);
    showMesh(
      child(this.columnHighlight, "Edges"),
      hiEdges.build(),
      flatMaterial(this.unlitMaterial, COLOR.amber),
    ).setRenderOrder(ORDER.world + 1);
    this.columnHighlight.enabled = false;

    // Post for the shoulder-height anchor: a slender 4 cm tube 0.35 m along the edge (out of
    // the wearer's face), capped just above the ring, with a square arm on the ring's own line
    // that ends at the ring's outer rim, so post, arm and ring read as one fitting. The arm
    // shows only while the post is the chosen anchor (seen end-on it reads as a slab).
    const postX = -0.35;
    const ringH = DEMO_ANCHOR_HEIGHTS.POST + 0.03;
    const pc = P(postX, POST_RING_Y);
    const post = new LineMesh();
    post.addCylinder(pc.x, pc.z, 0, (ringH + 0.04) * 100, 2, 24);
    this.solid(S, "Post", post, "postSteel", WORLD.postSteel);
    const arm = new LineMesh();
    const rim = (RING_RADIUS_CM + RING_WIDTH_CM / 2) / 100;
    const armMin = P(postX, POST_RING_Y - 0.015, ringH - 0.015);
    const armMax = P(-rim, POST_RING_Y + 0.015, ringH + 0.015);
    this.box(arm, armMin, armMax);
    this.postArm = this.solid(S, "PostArm", arm, "postSteel", WORLD.postSteel);
    this.postArm.enabled = this.chosen === "POST";
    // Tested down the post, along the arm and at the arm's eight corners: seen end-on from
    // close by, the arm is a slab much wider than its centre line.
    const armCorners: vec3[] = [];
    for (const x of [armMin.x, armMax.x]) {
      for (const y of [armMin.y, armMax.y]) {
        for (const z of [armMin.z, armMax.z]) {
          armCorners.push(new vec3(x, y, z));
        }
      }
    }
    this.dimmable(
      "postSteel",
      this.along(P(postX, POST_RING_Y, 0), P(postX, POST_RING_Y, ringH)).concat(
        this.along(P(postX, POST_RING_Y, ringH), P(-0.04, POST_RING_Y, ringH)),
        armCorners,
      ),
    );

    // Gantry: the overhead beam along the edge (20 x 30 cm) is the front rail of a steel frame
    // over the work area, on a post and the mast, with an arm from each end back to a rear leg
    // and a rear rail between them. The legs stand outside the work zone.
    const beamLow = DEMO_ANCHOR_HEIGHTS.BEAM;
    const beamEnd = c + r + 0.3;
    const armXs = [L + 0.15, beamEnd - 0.1];
    const rear = 1.8;
    const beam = new LineMesh();
    this.box(beam, P(L, -0.1, beamLow), P(beamEnd, 0.1, beamLow + 0.3));
    this.box(beam, P(L + 0.05, -0.1, 0), P(L + 0.25, 0.1, beamLow));
    for (const x of armXs) {
      this.box(beam, P(x - 0.06, 0.1, beamLow + 0.1), P(x + 0.06, rear, beamLow + 0.3));
      this.box(beam, P(x - 0.06, rear - 0.12, 0), P(x + 0.06, rear, beamLow + 0.1));
    }
    this.box(beam, P(armXs[0], rear - 0.12, beamLow + 0.1), P(armXs[1], rear, beamLow + 0.3));
    this.solid(S, "Beam", beam, "paint", WORLD.paint);
    // Tested along the lower edges (what the wearer sees from below) and down the legs.
    let gantry = this.along(P(L, -0.1, beamLow), P(beamEnd, -0.1, beamLow))
      .concat(this.along(P(L, 0.1, beamLow), P(beamEnd, 0.1, beamLow)))
      .concat(this.along(P(L + 0.15, 0, 0), P(L + 0.15, 0, beamLow)))
      .concat(this.along(P(armXs[0], rear, beamLow + 0.1), P(armXs[1], rear, beamLow + 0.1)));
    for (const x of armXs) {
      gantry = gantry
        .concat(this.along(P(x, 0.1, beamLow + 0.1), P(x, rear, beamLow + 0.1)))
        .concat(this.along(P(x, rear, 0), P(x, rear, beamLow)));
    }
    this.dimmable("paint", gantry);

    // Props for scale, away from the anchors and the swing path.
    if (this.showProps) {
      const props = child(S, "Props");
      // Pallet with boxes on the terrace.
      const pallet = new LineMesh();
      this.box(pallet, P(-2.4, -2.0, -drop), P(-1.2, -2.8, -drop + 0.14));
      this.solid(props, "Pallet", pallet, "wood", WORLD.wood);
      const boxes = new LineMesh();
      this.box(boxes, P(-2.35, -2.05, -drop + 0.14), P(-1.8, -2.45, -drop + 0.6));
      this.box(boxes, P(-1.75, -2.05, -drop + 0.14), P(-1.25, -2.45, -drop + 0.5));
      this.box(boxes, P(-2.3, -2.5, -drop + 0.14), P(-1.7, -2.75, -drop + 0.45));
      this.box(boxes, P(-2.25, -2.1, -drop + 0.6), P(-1.85, -2.4, -drop + 0.92));
      this.solid(props, "Boxes", boxes, "cardboard", WORLD.cardboard);
      const stack = this.along(P(-2.4, -2.0, -drop + 0.9), P(-1.2, -2.8, -drop));
      this.dimmable("wood", stack);
      this.dimmable("cardboard", stack);
      // Short guardrail at the far left of the edge (top rail 1.07 m, mid rail, kickplate).
      const rail = new LineMesh();
      const ra = L + 0.05;
      const rb = L + 1.25;
      for (const x of [ra, (ra + rb) / 2, rb]) {
        this.box(rail, P(x - 0.025, 0.05, 0), P(x + 0.025, 0.1, 1.07));
      }
      this.box(rail, P(ra, 0.05, 1.03), P(rb, 0.1, 1.07));
      this.box(rail, P(ra, 0.05, 0.52), P(rb, 0.1, 0.55));
      this.box(rail, P(ra, 0.05, 0), P(rb, 0.07, 0.1));
      this.solid(props, "Guardrail", rail, "rail", WORLD.rail);
      this.guardrailBox = { min: P(ra - 0.1, 0, 0), max: P(rb + 0.1, 0.15, 1.15) };
      this.dimmable(
        "rail",
        this.along(P(ra, 0.075, 1.05), P(rb, 0.075, 1.05)).concat(
          this.along(P(ra, 0.075, 0), P(ra, 0.075, 1.05)),
          this.along(P(rb, 0.075, 0), P(rb, 0.075, 1.05)),
        ),
      );
    }

    // An honest caption: a low plaque standing on the right-hand kerb near the edge, turned to
    // face the home pose. It is off to the side, so it never stands behind the console.
    const badge = child(S, "StandInBadge");
    this.badge = badge;
    const badgeAt = P(R + 0.1, 0.9, 0.3 + SIGN_HALF_H / 100);
    badge.getTransform().setLocalPosition(badgeAt);
    const toHome = P(0, EDITOR_ROOF.startBackM, 1.6).sub(badgeAt);
    const flatTo = new vec3(toHome.x, 0, toHome.z).normalize();
    badge.getTransform().setLocalRotation(quat.lookAt(flatTo, vec3.up()));
    const badgeText = makeText(child(badge, "StandInLabel"), SIGN_TEXT, {
      capCm: SIGN_CAP,
      align: "center",
      color: rgb(214, 218, 222),
      order: ORDER.site + 3,
    });
    badgeText.depthTest = true;
    const plateMesh = new LineMesh();
    plateMesh.addQuad(
      new vec3(-SIGN_HALF_W, -SIGN_HALF_H, -1),
      new vec3(SIGN_HALF_W, -SIGN_HALF_H, -1),
      new vec3(SIGN_HALF_W, SIGN_HALF_H, -1),
      new vec3(-SIGN_HALF_W, SIGN_HALF_H, -1),
    );
    showMesh(
      child(badge, "BadgePlate"),
      plateMesh.build(),
      this.lit("badge", rgb(70, 76, 84)),
    ).setRenderOrder(ORDER.site + 2);

    // Anchor rings (tool graphics): ice, 8 cm across. The deck and beam rings lie flat; the
    // post's ring stands on its arm leaning back 30 degrees, so from eye level it reads as a
    // ring, not a line. The chosen one is bright and larger. Each has a world label in set-up.
    const ring = (which: DemoAnchor, center: vec3, axis: vec3): void => {
      const m = new LineMesh();
      m.addRing(vec3.zero(), axis, RING_RADIUS_CM, RING_WIDTH_CM, 72);
      const mat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, RING_OPTION));
      const o = child(this.anchorsHost, "Ring" + which);
      o.getTransform().setLocalPosition(center);
      showMesh(o, m.build(), mat).setRenderOrder(ORDER.world);
      this.rings.set(which, mat);
      this.ringObjs.set(which, o);
      this.ringCentres.set(which, center);
      const n = axis.normalize();
      const u = n.cross(Math.abs(n.y) < 0.9 ? vec3.up() : vec3.right()).normalize();
      const v = n.cross(u);
      const r = RING_RADIUS_CM + RING_WIDTH_CM / 2;
      const rim: vec3[] = [];
      for (let i = 0; i < 12; i++) {
        const t = (2 * Math.PI * i) / 12;
        rim.push(u.uniformScale(r * Math.cos(t)).add(v.uniformScale(r * Math.sin(t))));
      }
      this.ringRims.set(which, rim);
      this.ringLabels.set(which, this.ringLabel(which));
    };
    ring("FOOT", this.getAnchorLocal("FOOT").add(new vec3(0, 1.5, 6)), up);
    ring(
      "POST",
      this.getAnchorLocal("POST").add(new vec3(0, 3, POST_RING_Y * 100)),
      new vec3(0, 0.5, 0.87),
    );
    ring("BEAM", this.getAnchorLocal("BEAM").add(new vec3(0, -5, 0)), up);

    // Colliders: Measure must hit the terrace beyond the edge; a hit on the roof is a miss.
    const colObj = child(this.floorHost, "FloorCollider");
    colObj.getTransform().setLocalPosition(P((TL + TR) / 2, F / 2, -drop).add(new vec3(0, -1, 0)));
    const collider = colObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const shape = Shape.createBoxShape();
    shape.size = new vec3((TR - TL) * 100, 2, -F * 100);
    collider.shape = shape;
    collider.fitVisual = false;
    this.floorCollider = collider;
    const deckColObj = child(S, "DeckCollider");
    deckColObj.getTransform().setLocalPosition(P((L + R) / 2, D / 2, -0.15));
    const deckCol = deckColObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const deckShape = Shape.createBoxShape();
    deckShape.size = new vec3((R - L) * 100, 30, D * 100);
    deckCol.shape = deckShape;
    deckCol.fitVisual = false;
    this.deckCollider = deckCol;
  }
}
