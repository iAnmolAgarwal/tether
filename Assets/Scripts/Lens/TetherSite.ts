/**
 * TetherSite: the stand-in site, built as a believable small warehouse
 * mezzanine with a real 3.0 m drop.
 *
 * Owns: the deck slab (steel with grating seams), a yellow safety stripe along
 * the edge, the deck legs, the concrete lower floor 3.0 m down (with the
 * collider Measure hits), the painted steel column (amber shell while it is
 * the swing hazard), the post, the overhead beam, a few props for scale
 * (pallet with boxes and a shelving unit on the lower floor, a short guardrail
 * away from the work spot), a "Stand-in site" caption on the lower floor in
 * front of the home pose, and the three anchor rings (tool graphics, 8 cm,
 * facing the wearer, the chosen one lit and larger) each with a small world
 * label on a dark plate (the anchor's name from Core) that shows while that
 * ring is in view, square on to the eyes beside the ring. The beam, the
 * post and the column dim while any part of them stands behind the interface,
 * so nothing bright pokes out beside a card.
 *
 * Separation rule: the WORLD is solid, matte and muted painted steel and
 * concrete (the post is a 5 cm tube; nothing in the world is in the tool's
 * colours); the TOOL is thin bright lines in ice, amber and mint. The world
 * is bright enough that the preview's own floor grid does not read through. Solid surfaces write depth, so tool graphics
 * genuinely behind them (the life-size figure below the deck) are hidden; the
 * HUD draws as an overlay and is never hidden.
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
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh } from "./TetherGeom";
import {
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  PLATE_FILL,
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
  concreteSeam: rgb(116, 113, 107),
  paint: rgb(118, 128, 142),
  steel: rgb(132, 128, 122),
  /** The column and the post: lighter, so on the additive display they read as solid, still muted. */
  columnPaint: rgb(172, 180, 192),
  postSteel: rgb(178, 174, 166),
  rail: rgb(186, 156, 64),
  wood: rgb(140, 116, 86),
  cardboard: rgb(158, 132, 96),
  rack: rgb(150, 104, 68),
};

/** World label text cap height at scale 1, cm (the label object is scaled to hold its angle). */
const LABEL_CAP = 2;
/** Half the height of a label's plate at scale 1, cm. */
const LABEL_PLATE_HALF = LABEL_CAP * 1.1;
/** Brightness of a stand-in piece while part of it is behind the interface. */
const DIMMED = 0.3;

/** A stand-in piece that dims behind the interface: where to test it, and its materials. */
interface Dimmable {
  samples: vec3[];
  materials: { material: Material; base: vec4 }[];
  level: number;
}

@component
export class TetherSite extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherSite – stand-in mezzanine, drop, column, anchors</span>',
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
  @hint("Child host (under StandInSite) for the lower floor and its collider")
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
  @hint("Lower floor out from the deck edge, metres")
  floorOutM: number = 8.0;

  @input
  @widget(new SliderWidget(0.3, 1.2, 0.05))
  @hint("Brightness of the solid stand-in surfaces (lower it rather than brightening the tool)")
  worldBrightness: number = 0.85;

  @input
  @hint("Show the props that give scale (pallet, shelving, guardrail)")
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

  /** Lights the chosen anchor ring at 100% and a third larger; the others stay at 55%. */
  setChosenAnchor(which: DemoAnchor | null): void {
    this.build();
    this.chosen = which;
    this.rings.forEach((m, a) => {
      m.mainPass.baseColor = withAlpha(COLOR.ice, a === which ? 1 : 0.4);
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
      const world = this.sceneObject.getTransform().getWorldTransform().multiplyPoint(centre);
      const near = Math.max(0, Math.min(1, (world.distance(eye) - 25) / 20));
      // Behind the interface a ring is hidden, so nothing shows through a card or the model
      // (tested at its centre and both sides: a ring is 8 cm across).
      const side = vec3.up().cross(world.sub(eye)).normalize().uniformScale(4.5);
      const behind =
        blocked && (blocked(world) || blocked(world.add(side)) || blocked(world.sub(side))) ? 0 : 1;
      m.mainPass.baseColor = withAlpha(COLOR.ice, (a === this.chosen ? 1 : 0.3) * near * behind);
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
      const inView =
        showLabels && d > 45 && d < rangeM * 100 && to.normalize().dot(forward) > cosLimit;
      obj.enabled = inView;
      if (!inView) {
        return;
      }
      // Beside the ring, facing the head: to its right; to its left when that spot is blocked
      // (behind the interface, or cut by the window's edge); else centred above or below it.
      const toEye = eye.sub(world).normalize();
      const flat = new vec3(toEye.x, 0, toEye.z);
      const facing = flat.length > 1e-3 ? flat.normalize() : vec3.forward();
      const rightOf = vec3.up().cross(facing).normalize();
      const tr = obj.getTransform();
      // About 0.75 degrees tall wherever the ring is (d is in cm).
      const scale = Math.max(0.6, d * 0.013) / LABEL_CAP;
      const width = t.text.length * LABEL_CAP * CHAR_WIDTH_PER_CAP * scale;
      const gap = 5 + d * 0.02;
      const above = new vec3(0, LABEL_PLATE_HALF * scale + 5, 0);
      const starts = [
        world.add(rightOf.uniformScale(gap)),
        world.add(rightOf.uniformScale(-gap - width)),
        world.add(rightOf.uniformScale(-width / 2)).add(above),
        world.add(rightOf.uniformScale(-width / 2)).sub(above),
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
      setTextColor(t, a === this.chosen ? COLOR.ice : COLOR.text, a === this.chosen ? 1 : 0.8);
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

  /** A ring's world label: the anchor's name, left-aligned from the object's origin, on a dark plate. */
  private ringLabel(which: DemoAnchor): Text {
    const name = ANCHOR_NAMES[which];
    const obj = child(this.anchorsHost, "RingLabel" + which);
    const t = makeText(obj, name, { capCm: LABEL_CAP, align: "left", order: ORDER.worldLabel });
    const pad = LABEL_CAP * 0.6;
    const right = name.length * LABEL_CAP * CHAR_WIDTH_PER_CAP + pad;
    const plate = new LineMesh();
    plate.addQuad(
      new vec3(-pad, -LABEL_PLATE_HALF, -0.2),
      new vec3(right, -LABEL_PLATE_HALF, -0.2),
      new vec3(right, LABEL_PLATE_HALF, -0.2),
      new vec3(-pad, LABEL_PLATE_HALF, -0.2),
    );
    showMesh(
      child(obj, "Plate"),
      plate.build(),
      flatMaterial(this.unlitMaterial, withAlpha(PLATE_FILL, 0.85), true),
    ).setRenderOrder(ORDER.worldLabel - 1);
    obj.enabled = false;
    return t;
  }

  /** Hides the stand-in badge while it would sit behind the interface (no text over text). */
  setBadgeBlocked(blocked: (world: vec3) => boolean): void {
    const b = this.badge;
    if (!b) {
      return;
    }
    const at = b.getTransform().getWorldPosition();
    const half = b.getTransform().right.uniformScale(70);
    const up = b.getTransform().up.uniformScale(14);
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

    // Deck slab, 30 cm thick, steel, with grating seams every 0.5 m and a yellow stripe at the edge.
    const deck = new LineMesh();
    this.box(deck, P(L, 0.15, -0.3), P(R, D, 0));
    this.solid(S, "DeckSlab", deck, "deck", WORLD.deck);
    const seams = new LineMesh();
    for (let x = Math.ceil(L * 2) / 2; x <= R; x += 0.5) {
      seams.addFlatRibbon([P(x, 0.17, 0.003), P(x, D, 0.003)], 0.8, up, false);
    }
    for (let y = 0.65; y <= D; y += 0.5) {
      seams.addFlatRibbon([P(L, y, 0.003), P(R, y, 0.003)], 0.8, up, false);
    }
    this.solid(S, "DeckSeams", seams, "seam", WORLD.seam);
    const stripe = new LineMesh();
    this.box(stripe, P(L, 0, -0.3), P(R, 0.15, 0.002));
    this.solid(S, "EdgeStripe", stripe, "stripe", WORLD.stripe);
    // Deck legs to the lower floor, well back from the edge.
    const legs = new LineMesh();
    for (const x of [L + 0.3, -1.0, 1.9, R - 0.3]) {
      this.box(legs, P(x - 0.08, D - 0.5, -drop), P(x + 0.08, D - 0.34, -0.3));
    }
    this.solid(S, "DeckLegs", legs, "steel", WORLD.steel);

    // Lower floor: concrete, 3.0 m down, running under the deck and well out beyond the edge.
    const floor = new LineMesh();
    this.box(floor, P(L - 3, F, -drop - 0.1), P(R + 3, D + 1, -drop));
    this.solid(this.floorHost, "LowerFloor", floor, "concrete", WORLD.concrete);
    const joints = new LineMesh();
    for (let x = Math.ceil(L - 3); x <= R + 3; x += 2) {
      joints.addFlatRibbon([P(x, F, -drop + 0.003), P(x, D + 1, -drop + 0.003)], 1, up, false);
    }
    for (let y = Math.ceil(F); y <= D + 1; y += 2) {
      joints.addFlatRibbon([P(L - 3, y, -drop + 0.003), P(R + 3, y, -drop + 0.003)], 1, up, false);
    }
    this.solid(this.floorHost, "FloorJoints", joints, "concreteSeam", WORLD.concreteSeam);

    // Column: painted steel, 30 cm across, from the lower floor up to carry the beam.
    const c = DEMO_COLUMN_CENTRE;
    const r = DEMO_COLUMN_RADIUS;
    const cc = P(c, 0);
    const colTop = DEMO_ANCHOR_HEIGHTS.BEAM;
    const col = new LineMesh();
    col.addCylinder(cc.x, cc.z, -drop * 100, colTop * 100, r * 100, 20);
    this.solid(S, "Column", col, "columnPaint", WORLD.columnPaint);
    this.dimmable("columnPaint", this.along(P(c, 0, -drop), P(c, 0, colTop)));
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

    // Post for the shoulder-height anchor: a slender 5 cm tube 0.35 m along the edge (out of
    // the wearer's face), with a thin bracket arm carrying the ring to the anchor point.
    const postX = -0.35;
    const pc = P(postX, 0.08);
    const post = new LineMesh();
    post.addCylinder(pc.x, pc.z, 0, (DEMO_ANCHOR_HEIGHTS.POST + 0.08) * 100, 2.5, 12);
    this.box(
      post,
      P(postX, 0.065, DEMO_ANCHOR_HEIGHTS.POST + 0.035),
      P(-0.04, 0.095, DEMO_ANCHOR_HEIGHTS.POST + 0.065),
    );
    this.solid(S, "Post", post, "postSteel", WORLD.postSteel);
    this.dimmable(
      "postSteel",
      this.along(P(postX, 0.08, 0), P(postX, 0.08, DEMO_ANCHOR_HEIGHTS.POST)).concat(
        this.along(
          P(postX, 0.08, DEMO_ANCHOR_HEIGHTS.POST),
          P(-0.04, 0.08, DEMO_ANCHOR_HEIGHTS.POST),
        ),
      ),
    );

    // Overhead beam along the edge (20 x 30 cm) on two posts, carrying the beam anchor.
    const beam = new LineMesh();
    this.box(
      beam,
      P(L, -0.1, DEMO_ANCHOR_HEIGHTS.BEAM),
      P(c + r + 0.3, 0.1, DEMO_ANCHOR_HEIGHTS.BEAM + 0.3),
    );
    this.box(beam, P(L + 0.05, -0.1, 0), P(L + 0.25, 0.1, DEMO_ANCHOR_HEIGHTS.BEAM));
    this.solid(S, "Beam", beam, "paint", WORLD.paint);
    // Tested along its two lower edges (what the wearer sees from below) and down its post.
    const beamEnd = c + r + 0.3;
    const beamLow = DEMO_ANCHOR_HEIGHTS.BEAM;
    this.dimmable(
      "paint",
      this.along(P(L, -0.1, beamLow), P(beamEnd, -0.1, beamLow))
        .concat(this.along(P(L, 0.1, beamLow), P(beamEnd, 0.1, beamLow)))
        .concat(this.along(P(L + 0.15, 0, 0), P(L + 0.15, 0, beamLow))),
    );

    // Props for scale, away from the anchors and the swing path.
    if (this.showProps) {
      const props = child(S, "Props");
      // Pallet with boxes on the lower floor.
      const pallet = new LineMesh();
      this.box(pallet, P(-2.4, -2.0, -drop), P(-1.2, -2.8, -drop + 0.14));
      this.solid(props, "Pallet", pallet, "wood", WORLD.wood);
      const boxes = new LineMesh();
      this.box(boxes, P(-2.35, -2.05, -drop + 0.14), P(-1.8, -2.45, -drop + 0.6));
      this.box(boxes, P(-1.75, -2.05, -drop + 0.14), P(-1.25, -2.45, -drop + 0.5));
      this.box(boxes, P(-2.3, -2.5, -drop + 0.14), P(-1.7, -2.75, -drop + 0.45));
      this.box(boxes, P(-2.25, -2.1, -drop + 0.6), P(-1.85, -2.4, -drop + 0.92));
      this.solid(props, "Boxes", boxes, "cardboard", WORLD.cardboard);
      // Shelving unit on the lower floor: uprights and three shelves.
      const rack = new LineMesh();
      const x0 = 2.2,
        x1 = 4.0,
        y0 = -4.2,
        y1 = -4.8;
      for (const x of [x0, x1]) {
        for (const y of [y0, y1]) {
          this.box(rack, P(x - 0.04, y - 0.04, -drop), P(x + 0.04, y + 0.04, -drop + 2.0));
        }
      }
      for (const h of [0.4, 1.1, 1.8]) {
        this.box(rack, P(x0, y0, -drop + h), P(x1, y1, -drop + h + 0.06));
      }
      this.solid(props, "Shelving", rack, "rack", WORLD.rack);
      const stock = new LineMesh();
      this.box(stock, P(2.4, -4.3, -drop + 1.16), P(3.0, -4.7, -drop + 1.5));
      this.box(stock, P(3.2, -4.3, -drop + 0.46), P(3.8, -4.7, -drop + 0.9));
      this.box(stock, P(2.5, -4.3, -drop + 1.86), P(3.4, -4.7, -drop + 2.15));
      this.solid(props, "ShelfStock", stock, "cardboard", WORLD.cardboard);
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
    }

    // An honest caption: a small upright badge on a stand on the lower floor, straight ahead of
    // the home pose and facing it, so it reads (not at a grazing angle) from the start pose.
    const badge = child(S, "StandInBadge");
    this.badge = badge;
    const badgeAt = P(-0.9, -7.0, -drop + 2.7);
    badge.getTransform().setLocalPosition(badgeAt);
    const toHome = P(0, 0.5, 1.6).sub(badgeAt);
    const flatTo = new vec3(toHome.x, 0, toHome.z).normalize();
    badge.getTransform().setLocalRotation(quat.lookAt(flatTo, vec3.up()));
    const badgeText = makeText(child(badge, "StandInLabel"), "Stand-in site", {
      capCm: 11,
      align: "center",
      color: rgb(214, 218, 222),
      order: ORDER.site + 3,
    });
    badgeText.depthTest = true;
    const bw = "Stand-in site".length * 11 * 0.73 + 18;
    const plateMesh = new LineMesh();
    plateMesh.addQuad(
      new vec3(-bw / 2, -13, -1),
      new vec3(bw / 2, -13, -1),
      new vec3(bw / 2, 13, -1),
      new vec3(-bw / 2, 13, -1),
    );
    showMesh(
      child(badge, "BadgePlate"),
      plateMesh.build(),
      this.lit("badge", rgb(70, 76, 84)),
    ).setRenderOrder(ORDER.site + 2);
    const stand = new LineMesh();
    stand.addCylinder(0, -2, -270, -13, 2, 8);
    showMesh(
      child(badge, "BadgeStand"),
      stand.build(),
      this.lit("steel", WORLD.steel),
    ).setRenderOrder(ORDER.site);

    // Anchor rings (tool graphics): ice, 8 cm across, lying flat like a D-ring on its bracket
    // (so from the work spot a ring reads as a small ellipse, not a disc in the face); the
    // chosen one 100% and larger. Each has a world label shown while in view.
    const ring = (which: DemoAnchor, center: vec3, axis: vec3): void => {
      const m = new LineMesh();
      m.addRing(vec3.zero(), axis, 4, 0.9, 24);
      const mat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.4));
      const o = child(this.anchorsHost, "Ring" + which);
      o.getTransform().setLocalPosition(center);
      showMesh(o, m.build(), mat).setRenderOrder(ORDER.world);
      this.rings.set(which, mat);
      this.ringObjs.set(which, o);
      this.ringCentres.set(which, center);
      this.ringLabels.set(which, this.ringLabel(which));
    };
    ring("FOOT", this.getAnchorLocal("FOOT").add(new vec3(0, 1.5, 6)), up);
    ring("POST", this.getAnchorLocal("POST").add(new vec3(0, 0, 3)), up);
    ring("BEAM", this.getAnchorLocal("BEAM").add(new vec3(0, -5, 0)), up);

    // Colliders: Measure must hit the lower floor beyond the edge; a hit on the deck is a miss.
    const colObj = child(this.floorHost, "FloorCollider");
    colObj.getTransform().setLocalPosition(P((L + R) / 2, F / 2, -drop).add(new vec3(0, -1, 0)));
    const collider = colObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const shape = Shape.createBoxShape();
    shape.size = new vec3((R - L + 6) * 100, 2, -F * 100);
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
