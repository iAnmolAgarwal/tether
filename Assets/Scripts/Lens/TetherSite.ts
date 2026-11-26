/**
 * TetherSite: the stand-in site, built as a believable small warehouse
 * mezzanine with a real 3.0 m drop.
 *
 * Owns: the deck slab (steel with grating seams), a yellow safety stripe along
 * the edge, the deck legs, the concrete lower floor 3.0 m down (with the
 * collider Measure hits), the painted steel column (amber shell while it is
 * the swing hazard), the post, the overhead beam, a few props for scale
 * (pallet with boxes and a shelving unit on the lower floor, a short guardrail
 * away from the work spot), a small "Stand-in site" caption, and the three
 * anchor rings (tool graphics, the chosen one lit).
 *
 * Separation rule: the WORLD is solid, matte and mid-tone (lit material,
 * nothing near black, nothing as bright as the tool); the TOOL is thin bright
 * lines in ice, amber and mint. Solid surfaces write depth, so tool graphics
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
import { COLOR, ORDER, child, flatMaterial, withAlpha } from "./TetherTheme";

/** Matte, mid-tone, slightly desaturated world colours. */
function rgb(r: number, g: number, b: number): vec4 {
  return new vec4(r / 255, g / 255, b / 255, 1);
}
const WORLD = {
  deck: rgb(118, 124, 130),
  seam: rgb(92, 97, 103),
  stripe: rgb(196, 166, 62),
  concrete: rgb(128, 126, 120),
  concreteSeam: rgb(108, 106, 101),
  paint: rgb(104, 120, 142),
  steel: rgb(124, 116, 106),
  rail: rgb(186, 156, 64),
  wood: rgb(140, 116, 86),
  cardboard: rgb(158, 132, 96),
  rack: rgb(150, 104, 68),
};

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

  /** Lights the chosen anchor ring at 100%; the others stay at 60%. */
  setChosenAnchor(which: DemoAnchor | null): void {
    this.build();
    this.rings.forEach((m, a) => {
      m.mainPass.baseColor = withAlpha(COLOR.ice, a === which ? 1 : 0.6);
    });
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

    // Column: painted steel, 30 cm across, from the lower floor to 3 m above the deck.
    const c = DEMO_COLUMN_CENTRE;
    const r = DEMO_COLUMN_RADIUS;
    const cc = P(c, 0);
    const colTop = 3.0;
    const col = new LineMesh();
    col.addCylinder(cc.x, cc.z, -drop * 100, colTop * 100, r * 100, 20);
    this.solid(S, "Column", col, "paint", WORLD.paint);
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

    // Post for the chest-height anchor: 0.35 m along the edge (out of the wearer's face),
    // with a bracket arm carrying the ring to the anchor point.
    const postX = -0.35;
    const pc = P(postX, 0.08);
    const post = new LineMesh();
    post.addCylinder(pc.x, pc.z, 0, (DEMO_ANCHOR_HEIGHTS.POST + 0.12) * 100, 3, 12);
    this.box(
      post,
      P(postX, 0.06, DEMO_ANCHOR_HEIGHTS.POST + 0.04),
      P(-0.04, 0.1, DEMO_ANCHOR_HEIGHTS.POST + 0.08),
    );
    this.solid(S, "Post", post, "steel", WORLD.steel);

    // Overhead beam along the edge (20 x 30 cm) on two posts, carrying the beam anchor.
    const beam = new LineMesh();
    this.box(
      beam,
      P(L, -0.1, DEMO_ANCHOR_HEIGHTS.BEAM),
      P(c + r + 0.3, 0.1, DEMO_ANCHOR_HEIGHTS.BEAM + 0.3),
    );
    this.box(beam, P(L + 0.05, -0.1, 0), P(L + 0.25, 0.1, DEMO_ANCHOR_HEIGHTS.BEAM));
    this.solid(S, "Beam", beam, "paint", WORLD.paint);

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

    // A small, honest caption on the deck.
    const label = child(S, "StandInLabel");
    label.getTransform().setLocalPosition(P(-2.6, 2.6, 0.006));
    label.getTransform().setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.right()));
    const lt = label.getComponent("Component.Text") as Text;
    const text = isNull(lt) ? (label.createComponent("Component.Text") as Text) : lt;
    text.text = "Stand-in site";
    text.size = Math.round(6 * (100 / 1.66));
    text.textFill.color = rgb(200, 204, 208);
    text.horizontalAlignment = HorizontalAlignment.Left;
    text.depthTest = true;
    text.setRenderOrder(ORDER.site + 2);

    // Anchor rings (tool graphics): ice, 10 cm across, 60%; the chosen one 100%.
    const ring = (which: DemoAnchor, center: vec3, axis: vec3): void => {
      const m = new LineMesh();
      m.addRing(center, axis, 5, 1.2, 24);
      const mat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.6));
      showMesh(child(this.anchorsHost, "Ring" + which), m.build(), mat).setRenderOrder(ORDER.world);
      this.rings.set(which, mat);
    };
    ring("FOOT", this.getAnchorLocal("FOOT").add(new vec3(0, 1.5, 6)), up);
    ring("POST", this.getAnchorLocal("POST").add(new vec3(0, 0, 3)), vec3.right());
    ring("BEAM", this.getAnchorLocal("BEAM").add(new vec3(0, -6, 0)), vec3.right());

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
