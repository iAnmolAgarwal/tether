/**
 * TetherSite: the stand-in site, built as the flat roof of a building with a
 * terrace 3.0 m below its fall edge.
 *
 * Owns: the roof surface (paving with seams), a yellow safety stripe along
 * the fall edge, a low kerb round the other three sides, the terrace 3.0 m
 * down that projects out under the fall edge (with the collider Measure
 * hits), the painted steel mast (amber shell while it is the swing hazard),
 * the anchor post with its bracket arm and base plate (so no ring floats on
 * nothing), a "Roof edge" marker standing on the fall edge during set-up (it
 * names the edge and the drop from a level gaze), the bright outlines that
 * make each structure read on the additive display (TetherWorldEdges), the
 * gantry frame whose front rail is the overhead beam, a few
 * props for scale (pallet with boxes on the terrace, a short guardrail away
 * from the work spot), a low "Stand-in site" plaque on the right-hand kerb,
 * and the three anchor rings (tool graphics, 8 cm, the chosen one lit and
 * larger, the others faint once one is chosen; the one whose option is targeted
 * grown, with a pulsing ring round it) each with a small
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
 * Separation rule: the WORLD is solid surfaces in low, muted tones with
 * bright outlines in steel white and safety yellow (nothing in the world is in
 * the tool's ice, amber or mint); the TOOL is the bright lines in those
 * colours. The additive display only adds light, so a surface is kept low (it
 * lets the real world and the tool through) and each structure is recognised
 * by its outline: the roof edge by its lit lip, the level below by its grid
 * and rim. The outlines step back while the fall is watched. Solid surfaces
 * write depth, so tool graphics genuinely behind them (the life-size figure
 * below the roof) are hidden; the HUD draws as an overlay and is never hidden.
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
  formatMetresDown,
  vec2,
} from "../Core/index";
import { EDITOR_ROOF, deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh } from "./TetherGeom";
import { WorldEdges } from "./TetherWorldEdges";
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

/** Matte, low-tone world surface colours; the outlines carry the shapes. */
function rgb(r: number, g: number, b: number): vec4 {
  return new vec4(r / 255, g / 255, b / 255, 1);
}
const WORLD = {
  deck: rgb(86, 92, 102),
  /** Paving joints: lighter than the deck, so it reads as a floor. */
  seam: rgb(140, 150, 164),
  stripe: rgb(212, 170, 40),
  concrete: rgb(96, 94, 90),
  /** The terrace below: darker than the roof, with a bright grid and rim. */
  terrace: rgb(58, 66, 82),
  terraceSeam: rgb(132, 150, 180),
  terraceEdge: rgb(214, 224, 238),
  paint: rgb(74, 84, 100),
  columnPaint: rgb(78, 88, 104),
  postSteel: rgb(110, 108, 102),
  rail: rgb(246, 196, 40),
  wood: rgb(96, 78, 56),
  cardboard: rgb(108, 90, 64),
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
const DECK_LIFT_M = 0.03;
/**
 * How far the drawn roof carries on past the kerbs: behind, and along the edge
 * to each side, m. The terrace below runs as far along the edge, so no side of
 * the scene's black roof or the dark under it shows through.
 */
const APRON_BACK_M = 5.0;
const APRON_SIDE_M = 3.0;
/** The column's surface and the far rim of the terrace are built in this many lengths. */
const COLUMN_LENGTHS = 7;
const RIM_LENGTHS = 9;
/** The edge's face stands this far out from the building's own, m, so the two never tear. */
const FACE_OUT_M = 0.012;
/** How strongly the outlines show while the fall is watched. */
const QUIET_OUTLINES = 0.45;
/** Opacity of a stand-in surface while part of it is behind the interface. */
const DIMMED = 0.18;
/** Anchor ring alpha: every option during set-up, the chosen one, the others once one is chosen. */
const RING_OPTION = 0.6;
/** An anchor ring's radius and band width, cm (8 cm across). */
const RING_RADIUS_CM = 4;
const RING_WIDTH_CM = 0.9;
const RING_CHOSEN = 1;
const RING_UNCHOSEN = 0.15;
/** A targeted ring grows by this much and gets a second, pulsing ring round it. */
const RING_HOVER_SCALE = 1.7;
const RING_CHOSEN_SCALE = 1.15;
const HALO_RADIUS = 1.75;
const HALO_WIDTH_CM = 0.45;
const HALO_PULSE_HZ = 1.5;
/** The post's ring: this far towards the wearer from the anchor point, on the bracket's line, m. */
const POST_RING_Y = 0.03;
/**
 * Where the anchor post stands along the edge, m: clear to the left of the
 * start console from the home pose, so it is seen from the window's bottom up
 * to its ring. Its radius, cm.
 */
const POST_X = -0.5;
const POST_RADIUS_CM = 2.2;
/**
 * The roof edge marker: its stanchion's place along the edge and back from it,
 * and its sign's span along the edge and above the deck, m (right of the start
 * console and above it from the home pose).
 */
const MARKER = { x: 0.51, y: 0.04, left: 0.16, low: 1.45, high: 1.6 };
/** The hook of the lifeline hanging from the beam: this far above the deck, cm. */
const REEL_HOOK_CM = 262;
/** Outlines of the painted steel, the safety yellow, in the world (not the tool's colours). */
const EDGE_STEEL = new vec4(0.92, 0.94, 0.96, 1);
const EDGE_YELLOW = new vec4(1, 0.84, 0.16, 1);
/** The lit lip of the roof edge, and the quieter rims of kerbs and props. */
const EDGE_LIP = new vec4(1, 0.95, 0.72, 1);
const EDGE_RIM = new vec4(0.66, 0.67, 0.66, 1);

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
  private reelLine: SceneObject | null = null;
  private rings: Map<DemoAnchor, Material> = new Map();
  private ringObjs: Map<DemoAnchor, SceneObject> = new Map();
  private ringLabels: Map<DemoAnchor, Text> = new Map();
  private dimmables: Dimmable[] = [];
  private ringCentres: Map<DemoAnchor, vec3> = new Map();
  /** Offsets from each ring's centre to points round its outer rim (local, unscaled). */
  private ringRims: Map<DemoAnchor, vec3[]> = new Map();
  private halos: Map<DemoAnchor, { obj: SceneObject; mat: Material }> = new Map();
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
    // Once the beam is clipped to, the wearer's own line hangs from it instead.
    if (this.reelLine) this.reelLine.enabled = which !== "BEAM";
    this.rings.forEach((m, a) => {
      m.mainPass.baseColor = withAlpha(COLOR.ice, this.ringAlpha(a));
      this.sizeRing(a);
    });
  }

  /** The targeted ring, or "" for none (tests). */
  getLitRing(): string {
    return this.hovered === null ? "" : this.hovered;
  }

  /** How much larger than drawn a ring is now. */
  getRingScale(a: DemoAnchor): number {
    const o = this.ringObjs.get(a);
    return o ? o.getTransform().getLocalScale().x : 0;
  }

  /** A ring's size: grown while targeted, a little larger once chosen. */
  private sizeRing(a: DemoAnchor): void {
    const o = this.ringObjs.get(a);
    if (!o) {
      return;
    }
    const k = a === this.hovered ? RING_HOVER_SCALE : a === this.chosen ? RING_CHOSEN_SCALE : 1;
    o.getTransform().setLocalScale(new vec3(k, k, k));
  }

  /** The pulsing ring round the targeted anchor, shown only while its own ring shows. */
  private lightHalo(a: DemoAnchor, shown: boolean): void {
    const h = this.halos.get(a);
    if (!h) {
      return;
    }
    const on = shown && a === this.hovered;
    h.obj.enabled = on;
    if (!on) {
      return;
    }
    const wave = 0.5 + 0.5 * Math.sin(getTime() * 2 * Math.PI * HALO_PULSE_HZ);
    const k = 1 + 0.16 * wave;
    h.obj.getTransform().setLocalScale(new vec3(k, k, k));
    h.mat.mainPass.baseColor = withAlpha(COLOR.ice, 0.95 - 0.4 * wave);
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
      this.sizeRing(a);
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
      this.lightHalo(a, alpha > 0.01);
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
      // About 0.75 degrees tall wherever the ring is (d is in cm); larger while it is targeted.
      const grow = a === this.hovered ? 1.2 : 1;
      const scale = (Math.max(0.6, d * 0.013) * grow) / LABEL_CAP;
      const width = t.text.length * LABEL_CAP * CHAR_WIDTH_PER_CAP * scale;
      const clearOfHalo = a === this.hovered ? RING_RADIUS_CM * RING_HOVER_SCALE * 1.2 : 0;
      const gap = 5 + d * 0.02 + clearOfHalo;
      const above = new vec3(0, LABEL_HALF_HEIGHT * scale + 5 + clearOfHalo, 0);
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
        // Faded, not darkened: a dark surface would punch a black hole in the roof behind it.
        const c = m.base;
        const pass = m.material.mainPass;
        pass.baseColor = new vec4(c.x, c.y, c.z, d.level);
        pass.blendMode = d.level > 0.99 ? BlendMode.Disabled : BlendMode.Normal;
        // A faded piece is a ghost: it must not cut a notch out of a ring drawn after it.
        pass.depthWrite = d.level > 0.95;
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

  /**
   * A ring's world label: the anchor's name, left-aligned from the object's
   * origin, on a dark patch that takes the roof's own paint out from behind
   * the words (the edge stripe under the foot ring).
   */
  private ringLabel(which: DemoAnchor): Text {
    const name = ANCHOR_NAMES[which];
    const obj = child(this.anchorsHost, "RingLabel" + which);
    const t = makeText(obj, name, { capCm: LABEL_CAP, align: "left", order: ORDER.worldLabel });
    const end = name.length * LABEL_CAP * CHAR_WIDTH_PER_CAP + 0.7;
    const patch = new LineMesh();
    patch.addQuad(
      new vec3(-0.7, -LABEL_HALF_HEIGHT, -0.1),
      new vec3(end, -LABEL_HALF_HEIGHT, -0.1),
      new vec3(end, LABEL_HALF_HEIGHT, -0.1),
      new vec3(-0.7, LABEL_HALF_HEIGHT, -0.1),
    );
    showMesh(
      child(obj, "Patch"),
      patch.build(),
      flatMaterial(this.unlitMaterial, new vec4(0, 0, 0, 0.6), true),
    ).setRenderOrder(ORDER.worldLabel - 1);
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
  private edges: WorldEdges[] = [];
  private quiet = false;
  private frame = 0;
  private marker: SceneObject | null = null;
  private markerSign: SceneObject | null = null;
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

  /**
   * Draws the outlines for this frame: turned to the eyes, and none where the
   * interface stands in front of them (`blocked` tests a world point).
   */
  updateOutlines(eye: vec3, blocked: (world: vec3) => boolean, quiet: boolean): void {
    if (!this.built) {
      return;
    }
    if (quiet !== this.quiet) {
      this.quiet = quiet;
      this.edges.forEach((e) => e.setStrength(quiet ? QUIET_OUTLINES : 1));
    }
    // Every other frame is plenty, and halves the cost of the tests.
    this.frame = (this.frame + 1) % 2;
    if (this.frame !== 0) {
      return;
    }
    const t = this.sceneObject.getTransform();
    const toWorld = t.getWorldTransform();
    const localEye = t.getInvertedWorldTransform().multiplyPoint(eye);
    const hidden = (a: vec3, b: vec3): boolean =>
      blocked(toWorld.multiplyPoint(a)) ||
      blocked(toWorld.multiplyPoint(b)) ||
      blocked(toWorld.multiplyPoint(vec3.lerp(a, b, 0.5)));
    for (const e of this.edges) {
      e.update(localEye, hidden);
    }
  }

  /**
   * Shows the "Roof edge" marker (during set-up); its sign steps out while it
   * would sit behind the interface.
   */
  setEdgeMarker(on: boolean, blocked: (world: vec3) => boolean): void {
    if (!this.marker || !this.markerSign) {
      return;
    }
    this.marker.enabled = on;
    if (!on) {
      return;
    }
    const clear = !this.signCorners().some(blocked);
    if (this.markerSign.enabled !== clear) {
      this.markerSign.enabled = clear;
    }
  }

  /**
   * The outlines (world) of what is drawn at the anchors and on the edge: each
   * ring (the post's with its bracket arm), the labels and the "Roof edge" sign.
   */
  getFixtureOutlines(): vec3[][] {
    const toWorld = this.sceneObject.getTransform().getWorldTransform();
    const out = this.getLabelOutlines();
    this.ringCentres.forEach((c, a) => {
      const points = (this.ringRims.get(a) ?? []).map((d) => toWorld.multiplyPoint(c.add(d)));
      if (a === "POST") {
        points.push(toWorld.multiplyPoint(new vec3(POST_X * 100, c.y, c.z)));
      }
      out.push(points);
    });
    if (this.isEdgeMarkerShown()) {
      out.push(this.signCorners());
    }
    return out;
  }

  /** True while the "Roof edge" sign is on show. */
  isEdgeMarkerShown(): boolean {
    return this.markerSign !== null && this.markerSign.isEnabledInHierarchy;
  }

  /** The corners and middle of the "Roof edge" sign, world. */
  private signCorners(): vec3[] {
    const toWorld = this.sceneObject.getTransform().getWorldTransform();
    const mid = (MARKER.left + MARKER.x) / 2;
    const out: vec3[] = [];
    for (const h of [MARKER.low, MARKER.high]) {
      for (const x of [MARKER.left, mid, MARKER.x]) {
        out.push(toWorld.multiplyPoint(deckToLocal(vec2(x, MARKER.y), h)));
      }
    }
    return out;
  }

  getStandInDeckHeightM(): number {
    return defaultSettings().deckHeight;
  }

  getAnchorLocal(which: DemoAnchor): vec3 {
    const a = demoAnchor(which);
    return deckToLocal(a.position, a.height);
  }

  /** The centre of an anchor's drawn ring, local cm. */
  getRingLocal(which: DemoAnchor): vec3 {
    this.build();
    return this.ringCentres.get(which) ?? this.getAnchorLocal(which);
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

  /** A set of outlines under `parent`, in one colour, drawn over the solids and hidden by them. */
  private outlines(parent: SceneObject, name: string, color: vec4): WorldEdges {
    const m = flatMaterial(this.unlitMaterial, color);
    m.mainPass.depthTest = true;
    m.mainPass.blendMode = BlendMode.Normal;
    const e = new WorldEdges(parent, name, m, ORDER.site + 1);
    this.edges.push(e);
    return e;
  }

  /** The corners of a post's square base plate on the deck, round (x, y), local cm. */
  private basePlate(x: number, y: number): vec3[] {
    const h = DECK_LIFT_M + 0.015;
    const r = 0.08;
    const front = Math.max(0.005, y - r);
    return [
      [x - r, front],
      [x + r, front],
      [x + r, y + r],
      [x - r, y + r],
    ].map(([px, py]) => deckToLocal(vec2(px, py), h));
  }

  /**
   * The "Roof edge" marker: a yellow stanchion on the fall edge with a sign
   * giving the drop to the terrace, high enough to be seen from a level gaze.
   */
  private buildEdgeMarker(parent: SceneObject, drop: number): void {
    const marker = child(parent, "EdgeMarker");
    this.marker = marker;
    const foot = deckToLocal(vec2(MARKER.x, MARKER.y), 0);
    const top = deckToLocal(vec2(MARKER.x, MARKER.y), MARKER.high);
    const pole = new LineMesh();
    pole.addCylinder(foot.x, foot.z, 0, top.y, 2, 16);
    this.solid(marker, "Stanchion", pole, "rail", WORLD.rail);
    const stem = this.outlines(marker, "StanchionEdges", EDGE_YELLOW);
    stem.silhouette(foot, top, 2, 0.8);
    stem.path(this.basePlate(MARKER.x, MARKER.y), 1.1, true);
    stem.build();
    const sign = child(marker, "Sign");
    this.markerSign = sign;
    const frame = this.outlines(sign, "Frame", EDGE_YELLOW);
    const at = (x: number, h: number): vec3 => deckToLocal(vec2(x, MARKER.y), h);
    frame.path(
      [
        at(MARKER.left, MARKER.low),
        at(MARKER.x, MARKER.low),
        at(MARKER.x, MARKER.high),
        at(MARKER.left, MARKER.high),
      ],
      0.9,
      true,
    );
    frame.build();
    const words = (name: string, text: string, cap: number, h: number, color: vec4): void => {
      const o = child(sign, name);
      o.getTransform().setLocalPosition(at((MARKER.left + MARKER.x) / 2 - 0.008, h));
      const t = makeText(o, text, { capCm: cap, align: "center", color, order: ORDER.site + 3 });
      t.depthTest = true;
    };
    words("Name", "Roof edge", 3.6, MARKER.high - 0.043, EDGE_YELLOW);
    words("Drop", formatMetresDown(drop) + " drop", 3.1, MARKER.low + 0.04, COLOR.text);
  }

  /** The retractable lifeline waiting on the beam: its reel, the line hanging down and its hook. */
  private buildReelLine(parent: SceneObject): SceneObject {
    const top = this.getAnchorLocal("BEAM");
    const reel = top.add(new vec3(0, -16, 0));
    const hook = new vec3(top.x, REEL_HOOK_CM, top.z);
    const m = new LineMesh();
    m.addSegment(top.add(new vec3(0, -6, 0)), reel, 1);
    m.addWireBox(reel.add(new vec3(-6, -13, -4)), reel.add(new vec3(6, 0, 4)), 1.3);
    m.addSegment(reel.add(new vec3(0, -13, 0)), hook.add(new vec3(0, 5, 0)), 0.8);
    m.addRing(hook, vec3.forward(), 4.5, 1, 20);
    const material = flatMaterial(this.unlitMaterial, EDGE_STEEL);
    material.mainPass.depthTest = true;
    const o = child(parent, "BeamLifeline");
    showMesh(o, m.build(), material).setRenderOrder(ORDER.site + 1);
    return o;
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

    // Roof surface with seams every 0.5 m, a yellow stripe with a lit lip along the fall edge
    // and the face of the edge below it. They lie on the building's own roof, so they are drawn
    // one-sided: from the street they must not show through the building below.
    // The drawn surfaces sit DECK_LIFT_M above the building's black roof, so its faces never
    // fight them for depth (the black slices and blotches), the face stands FACE_OUT_M out from
    // the building's, and the surface carries on past the kerbs as an apron, so the scene's
    // black roof does not show round the site. The fall edge and every number stay where they
    // are; only the paint is moved.
    const lift = DECK_LIFT_M;
    const out = -FACE_OUT_M;
    const WL = L - APRON_SIDE_M;
    const WR = R + APRON_SIDE_M;
    const back = D + APRON_BACK_M;
    const deck = new LineMesh();
    deck.addQuad(P(L, D, lift), P(R, D, lift), P(R, 0.15, lift), P(L, 0.15, lift));
    deck.addQuad(
      P(WL, back, lift),
      P(L - 0.2, back, lift),
      P(L - 0.2, 0.15, lift),
      P(WL, 0.15, lift),
    );
    deck.addQuad(
      P(R + 0.2, back, lift),
      P(WR, back, lift),
      P(WR, 0.15, lift),
      P(R + 0.2, 0.15, lift),
    );
    deck.addQuad(
      P(L - 0.2, back, lift),
      P(R + 0.2, back, lift),
      P(R + 0.2, D + 0.2, lift),
      P(L - 0.2, D + 0.2, lift),
    );
    // Under the side kerbs and between them and the roof.
    for (const x of [L - 0.2, R]) {
      deck.addQuad(
        P(x, D + 0.2, lift),
        P(x + 0.2, D + 0.2, lift),
        P(x + 0.2, 0.15, lift),
        P(x, 0.15, lift),
      );
    }
    deck.addQuad(P(L, D + 0.2, lift), P(R, D + 0.2, lift), P(R, D, lift), P(L, D, lift));
    this.fromAbove(S, "DeckSlab", deck, "deck", WORLD.deck);
    const seams = new LineMesh();
    for (let x = Math.ceil(WL * 2) / 2; x <= WR; x += 0.5) {
      seams.addFlatRibbon([P(x, 0.17, lift + 0.007), P(x, back, lift + 0.007)], 0.8, up, false);
    }
    for (let y = 0.65; y <= back; y += 0.5) {
      seams.addFlatRibbon([P(WL, y, lift + 0.007), P(WR, y, lift + 0.007)], 0.8, up, false);
    }
    this.fromAbove(S, "DeckSeams", seams, "seam", WORLD.seam);
    const stripe = new LineMesh();
    stripe.addQuad(P(WL, 0.15, lift), P(WR, 0.15, lift), P(WR, out, lift), P(WL, out, lift));
    this.fromAbove(S, "EdgeStripe", stripe, "stripe", WORLD.stripe);
    const fascia = new LineMesh();
    fascia.addQuad(P(WL, out, -0.3), P(WR, out, -0.3), P(WR, out, lift), P(WL, out, lift));
    this.solid(S, "EdgeFascia", fascia, "stripe", WORLD.stripe);
    const lip = this.outlines(S, "RoofEdgeLip", EDGE_LIP);
    lip.line(P(WL, out, lift + 0.006), P(WR, out, lift + 0.006), 2.2);
    lip.line(P(WL, out - 0.004, -0.3), P(WR, out - 0.004, -0.3), 1.4);
    lip.build();
    // A low kerb round the back and the two sides, outside the walked roof; none on the fall edge.
    const kerb = new LineMesh();
    const rims = this.outlines(S, "KerbEdges", EDGE_RIM);
    for (const [a, b] of [
      [P(L - 0.2, 0.01, 0), P(L, D + 0.2, 0.3)],
      [P(R, 0.01, 0), P(R + 0.2, D + 0.2, 0.3)],
      [P(L, D, 0), P(R, D + 0.2, 0.3)],
    ]) {
      this.box(kerb, a, b);
      rims.path(
        [
          new vec3(a.x, b.y, a.z),
          new vec3(b.x, b.y, a.z),
          new vec3(b.x, b.y, b.z),
          new vec3(a.x, b.y, b.z),
        ],
        1,
        true,
      );
    }
    rims.build();
    this.solid(S, "RoofKerb", kerb, "concrete", WORLD.concrete);
    this.dimmable(
      "concrete",
      this.along(P(L - 0.1, 0, 0.3), P(L - 0.1, D + 0.1, 0.3))
        .concat(this.along(P(R + 0.1, 0, 0.3), P(R + 0.1, D + 0.1, 0.3)))
        .concat(this.along(P(L, D + 0.1, 0.3), P(R, D + 0.1, 0.3))),
    );

    // Terrace: a setback roof 3.0 m down, projecting out under the fall edge, with a grid
    // every metre and a bright rim, so it reads as a level below.
    const TL = WL;
    const TR = WR;
    const floor = new LineMesh();
    this.box(floor, P(TL, F, -drop - 0.25), P(TR, 0, -drop));
    this.solid(this.floorHost, "Terrace", floor, "terrace", WORLD.terrace);
    const joints = new LineMesh();
    for (let x = Math.ceil(TL); x <= TR; x += 1) {
      joints.addFlatRibbon([P(x, F, -drop + 0.012), P(x, 0, -drop + 0.012)], 1.6, up, false);
    }
    for (let y = Math.ceil(F) + 1; y < 0; y += 1) {
      joints.addFlatRibbon([P(TL, y, -drop + 0.012), P(TR, y, -drop + 0.012)], 1.6, up, false);
    }
    this.solid(this.floorHost, "TerraceJoints", joints, "terraceSeam", WORLD.terraceSeam);
    // The far rim is built in lengths, so only the length behind a panel fades.
    for (let i = 0; i < RIM_LENGTHS; i++) {
      const x0 = TL + ((TR - TL) * i) / RIM_LENGTHS;
      const x1 = TL + ((TR - TL) * (i + 1)) / RIM_LENGTHS;
      const key = "terraceRim" + i;
      const far = new LineMesh();
      this.box(far, P(x0, F, -drop - 0.25), P(x1, F + 0.07, -drop + 0.02));
      this.solid(this.floorHost, "TerraceRim" + i, far, key, WORLD.terraceEdge);
      this.dimmable(key, this.along(P(x0, F, -drop + 0.02), P(x1, F, -drop + 0.02)));
    }
    const edge = new LineMesh();
    this.box(edge, P(TL, F + 0.07, -drop - 0.25), P(TL + 0.07, 0, -drop + 0.02));
    this.box(edge, P(TR - 0.07, F + 0.07, -drop - 0.25), P(TR, 0, -drop + 0.02));
    this.solid(this.floorHost, "TerraceEdge", edge, "terraceEdge", WORLD.terraceEdge);

    // Column: a painted steel mast, 30 cm across, from the terrace up into the gantry's beam,
    // outlined down both sides and banded every metre.
    const c = DEMO_COLUMN_CENTRE;
    const r = DEMO_COLUMN_RADIUS;
    const cc = P(c, 0);
    const colTop = DEMO_ANCHOR_HEIGHTS.BEAM;
    const steelwork = this.outlines(S, "SteelEdges", EDGE_STEEL);
    steelwork.silhouette(P(c, 0, -drop), P(c, 0, colTop), r * 100, 1.4);
    for (let h = 0.5 - Math.ceil(drop); h < colTop; h += 1) {
      if (h > -drop) steelwork.ring(P(c, 0, h), r * 100 + 0.4, 1.1, 20);
    }
    // Its surface is built in lengths, so only the length behind a panel fades. Each is tested
    // down its middle and both sides: it is 30 cm across.
    for (let i = 0; i < COLUMN_LENGTHS; i++) {
      const low = -drop + ((colTop + drop) * i) / COLUMN_LENGTHS;
      const high = -drop + ((colTop + drop) * (i + 1)) / COLUMN_LENGTHS;
      const key = "columnPaint" + i;
      const col = new LineMesh();
      const top = i === COLUMN_LENGTHS - 1 ? high + 0.05 : high;
      col.addCylinder(cc.x, cc.z, low * 100, top * 100, r * 100, 20);
      this.solid(S, "Column" + i, col, key, WORLD.columnPaint);
      this.dimmable(
        key,
        this.along(P(c, 0, low), P(c, 0, high)).concat(
          this.along(P(c - r, 0, low), P(c - r, 0, high)),
          this.along(P(c + r, 0, low), P(c + r, 0, high)),
        ),
      );
    }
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

    // Post for the shoulder-height anchor: a slender tube to the left of the work spot, capped
    // just above the ring, with a bracket arm on the ring's own line that ends at the ring's
    // rim, so post, arm and ring read as one fitting from the first frame; a base plate on
    // the deck. Its outlines are what carry it on the additive display.
    const ringH = DEMO_ANCHOR_HEIGHTS.POST + 0.03;
    const postTop = ringH + 0.05;
    const pc = P(POST_X, POST_RING_Y);
    const post = new LineMesh();
    post.addCylinder(pc.x, pc.z, 0, postTop * 100, POST_RADIUS_CM, 24);
    this.solid(S, "Post", post, "postSteel", WORLD.postSteel);
    this.dimmable(
      "postSteel",
      this.along(P(POST_X, POST_RING_Y, 0), P(POST_X, POST_RING_Y, ringH)),
    );
    const steel = this.outlines(S, "AnchorEdges", EDGE_STEEL);
    steel.silhouette(
      P(POST_X, POST_RING_Y, 0),
      P(POST_X, POST_RING_Y, postTop),
      POST_RADIUS_CM,
      0.8,
    );
    steel.ring(P(POST_X, POST_RING_Y, postTop), POST_RADIUS_CM + 0.2, 0.7, 12);
    // Square base plates: only an anchor is drawn as a ring.
    steel.path(this.basePlate(POST_X, POST_RING_Y), 1.1, true);
    const rim = (RING_RADIUS_CM + RING_WIDTH_CM / 2) / 100;
    steel.line(P(POST_X + 0.022, POST_RING_Y, ringH), P(-rim, POST_RING_Y, ringH), 1.6);
    // The beam ring hangs from the beam on two short shackle rods.
    for (const side of [-1, 1]) {
      const x = side * RING_RADIUS_CM * 0.01;
      steel.line(P(x, 0, DEMO_ANCHOR_HEIGHTS.BEAM - 0.05), P(x, 0, DEMO_ANCHOR_HEIGHTS.BEAM), 0.9);
    }
    // The foot ring is a ring on a plate bolted to the deck.
    steel.path(
      [P(-0.09, 0.0, 0.025), P(0.09, 0.0, 0.025), P(0.09, 0.13, 0.025), P(-0.09, 0.13, 0.025)],
      1,
      true,
    );
    steel.build();
    this.buildEdgeMarker(S, drop);

    // Gantry: the overhead beam along the edge (20 x 30 cm) is the front rail of a steel frame
    // over the work area, on a post and the mast, with an arm from each end back to a rear leg
    // and a rear rail between them. The legs stand outside the work zone.
    const beamLow = DEMO_ANCHOR_HEIGHTS.BEAM;
    const beamEnd = c + r + 0.3;
    const armXs = [L + 0.15, beamEnd - 0.1];
    const rear = 1.8;
    const beam = new LineMesh();
    const member = (a: vec3, b: vec3): void => {
      this.box(beam, a, b);
      steelwork.box(a, b, 1.1);
    };
    member(P(L, -0.1, beamLow), P(beamEnd, 0.1, beamLow + 0.3));
    member(P(L + 0.05, -0.1, 0), P(L + 0.25, 0.1, beamLow));
    for (const x of armXs) {
      member(P(x - 0.06, 0.1, beamLow + 0.1), P(x + 0.06, rear, beamLow + 0.3));
      member(P(x - 0.06, rear - 0.12, 0), P(x + 0.06, rear, beamLow + 0.1));
    }
    member(P(armXs[0], rear - 0.12, beamLow + 0.1), P(armXs[1], rear, beamLow + 0.3));
    this.solid(S, "Beam", beam, "paint", WORLD.paint);
    steelwork.build();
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
      const crates = this.outlines(props, "PropEdges", EDGE_RIM);
      crates.box(P(-2.4, -2.0, -drop), P(-1.2, -2.8, -drop + 0.14), 1);
      crates.box(P(-2.35, -2.05, -drop + 0.14), P(-1.8, -2.45, -drop + 0.6), 1);
      crates.box(P(-1.75, -2.05, -drop + 0.14), P(-1.25, -2.45, -drop + 0.5), 1);
      crates.box(P(-2.25, -2.1, -drop + 0.6), P(-1.85, -2.4, -drop + 0.92), 1);
      crates.build();
      const stack = this.along(P(-2.4, -2.0, -drop + 0.9), P(-1.2, -2.8, -drop));
      this.dimmable("wood", stack);
      this.dimmable("cardboard", stack);
      // Short guardrail at the far left of the edge (top rail 1.07 m, mid rail, kickplate).
      const rail = new LineMesh();
      // Clear of the gantry's left post, so the two never share a face.
      const ra = L + 0.35;
      const rb = L + 1.55;
      for (const x of [ra, (ra + rb) / 2, rb]) {
        this.box(rail, P(x - 0.025, 0.05, 0), P(x + 0.025, 0.1, 1.07));
      }
      this.box(rail, P(ra, 0.05, 1.03), P(rb, 0.1, 1.07));
      this.box(rail, P(ra, 0.05, 0.52), P(rb, 0.1, 0.55));
      this.box(rail, P(ra, 0.05, 0), P(rb, 0.07, 0.1));
      this.solid(props, "Guardrail", rail, "rail", WORLD.rail);
      const guard = this.outlines(props, "GuardrailEdges", EDGE_YELLOW);
      guard.box(P(ra, 0.05, 1.03), P(rb, 0.1, 1.07), 0.8);
      guard.box(P(ra, 0.05, 0.52), P(rb, 0.1, 0.55), 0.8);
      guard.build();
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
      const halo = new LineMesh();
      halo.addRing(vec3.zero(), axis, RING_RADIUS_CM * HALO_RADIUS, HALO_WIDTH_CM, 72);
      const haloMat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.9), true);
      const haloObj = child(o, "Halo");
      showMesh(haloObj, halo.build(), haloMat).setRenderOrder(ORDER.world);
      haloObj.enabled = false;
      this.halos.set(which, { obj: haloObj, mat: haloMat });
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
    ring("FOOT", this.getAnchorLocal("FOOT").add(new vec3(0, DECK_LIFT_M * 100 + 1.8, 6)), up);
    ring(
      "POST",
      this.getAnchorLocal("POST").add(new vec3(0, 3, POST_RING_Y * 100)),
      new vec3(0, 0.5, 0.87),
    );
    ring("BEAM", this.getAnchorLocal("BEAM").add(new vec3(0, -5, 0)), up);
    this.reelLine = this.buildReelLine(S);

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
