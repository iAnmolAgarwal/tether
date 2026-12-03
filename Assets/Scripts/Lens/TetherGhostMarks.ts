/**
 * TetherGhostMarks: what the fall ghost lands on or hits. Plain module.
 *
 * Owns:
 * - FloorTarget: the ring at floor depth under the ghost (solid and see-through
 *   passes); when the fall hits, a pulsing double ring with short burst spikes;
 *   and the large result words ("0.81 m short") below it on screen.
 * - SwingMarks: the dashed swing path, its arrow head, the column shown
 *   through the roof, and at its face the impact burst with the "Column
 *   strike" words.
 * Must not: compute any length; they come from the caller.
 */
import { SwingPlan } from "./TetherGhostLayout";
import { LineMesh, SegmentSet, showMesh } from "./TetherGeom";
import { Tinted, depthSolid, oncePerPixel, seeThrough } from "./TetherGhostBody";
import {
  Head,
  LINE_BOX_CAPS,
  View,
  WorldLabel,
  capAt,
  outlinesOf,
  pointAt,
  seenFrom,
  viewFrom,
  wordsWidth,
} from "./TetherWorldLabel";
import { Box, boxAround, placeWords } from "./TetherScreenLayout";
import { COLOR, child } from "./TetherTheme";

const RING_CM = 35;
const OUTER_RING_CM = 52;
/** The rings lie this far above the floor, cm. */
const FLOOR_LIFT_CM = 3;
const SPIKES = 14;
/** Result words' cap height as an angle, degrees. */
const RESULT_DEG = 1.55;
const STRIKE_DEG = 1.35;

function ringMesh(radius: number, width: number): RenderMesh {
  const m = new LineMesh();
  const pts: vec3[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48;
    pts.push(new vec3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  m.addFlatRibbon(pts, width, vec3.up(), true);
  return m.build();
}

/** Short spikes thrown out from `centre` in the plane of `a` and `b`; `t` runs 0..1 as they fly. */
function burst(
  set: SegmentSet,
  centre: vec3,
  a: vec3,
  b: vec3,
  inner: number,
  length: number,
  t: number,
  width: number,
  clear: vec3 | null = null,
): void {
  for (let i = 0; i < SPIKES; i++) {
    const angle = (2 * Math.PI * (i + 0.5)) / SPIKES;
    const d = a.uniformScale(Math.cos(angle)).add(b.uniformScale(Math.sin(angle)));
    // None towards `clear`, where words stand.
    const long = clear !== null && d.dot(clear) > 0.8 ? 0 : i % 2 === 0 ? 1 : 0.55;
    const from = inner + length * 0.6 * t;
    set.set(
      i,
      centre.add(d.uniformScale(from)),
      centre.add(d.uniformScale(from + length * long * (1 - 0.35 * t))),
      long > 0 ? width * (1 - 0.5 * t) : 0,
    );
  }
  set.commit();
}

/**
 * Stands a line of words near `wanted` (local), moved as little as it must to
 * stay in the window and off `keepOff`; returns the room it takes there.
 */
function standWords(
  label: WorldLabel,
  head: Head,
  text: string,
  color: vec4,
  wanted: vec3,
  degrees: number,
  keepOff: readonly Box[],
): Box {
  const seen = seenFrom(head, wanted);
  const cap = capAt(seen.z, degrees);
  const width = wordsWidth(text, cap) / seen.z;
  const height = (LINE_BOX_CAPS * cap) / seen.z;
  const at = placeWords(seen.u, seen.v, width, height, keepOff);
  label.set(text, color);
  label.place(pointAt(head, at.u, at.v, seen.z), viewFrom(head, head.eye), cap, "center");
  return boxAround(
    [
      { u: at.u - width / 2, v: at.v - height / 2 },
      { u: at.u + width / 2, v: at.v + height / 2 },
    ],
    0.004,
  );
}

/** The level direction that is down the screen: where the result words stand. */
function towardsFeet(view: View): vec3 {
  const flat = new vec3(-view.up.x, 0, -view.up.z);
  return flat.length > 1e-3 ? flat.normalize() : vec3.forward();
}

export class FloorTarget {
  private root: SceneObject;
  private solid: SceneObject;
  private ghost: SceneObject;
  private outer: SceneObject;
  private spikes: SceneObject;
  private spikeSet = new SegmentSet(SPIKES);
  private tints: Tinted[] = [];
  private words: WorldLabel;
  private centre: vec3 = vec3.zero();
  private hit = false;
  private clock = 0;
  private text = "";
  private color: vec4 = COLOR.ice;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.root = child(parent, "FloorTarget");
    const part = (name: string, mesh: RenderMesh, t: Tinted, o: number): SceneObject => {
      const obj = child(this.root, name);
      showMesh(obj, mesh, t.material).setRenderOrder(o);
      this.tints.push(t);
      return obj;
    };
    const inner = ringMesh(RING_CM, 4);
    this.ghost = part("RingSeeThrough", inner, seeThrough(base, 0.3), order);
    this.solid = part("RingSolid", inner, depthSolid(base), order + 1);
    this.outer = part("OuterRing", ringMesh(OUTER_RING_CM, 3), seeThrough(base, 0.8), order);
    this.spikes = part("Spikes", this.spikeSet.getMesh(), seeThrough(base, 0.9), order);
    this.words = new WorldLabel(this.root, "ResultWords");
  }

  /**
   * @param centre the point on the floor under the ghost, local cm
   * @param words the result in large letters, or "" for none
   */
  set(centre: vec3, color: vec4, hit: boolean, words: string): void {
    this.centre = centre.add(new vec3(0, FLOOR_LIFT_CM, 0));
    this.hit = hit;
    this.text = words;
    this.color = color;
    this.tints.forEach((t) => t.setColor(color));
    [this.solid, this.ghost, this.outer].forEach((o) =>
      o.getTransform().setLocalPosition(this.centre),
    );
  }

  setFade(a: number): void {
    this.tints.forEach((t) => t.setFade(a));
  }

  /** The corners (world) of the result words while they show. */
  getOutlines(): vec3[][] {
    return outlinesOf([this.words]);
  }

  /**
   * @param landed the fall has reached its end (or the floor): the strike and the words show
   * @param read the wearer is watching it
   * @param keepOff the room on the window the words must not take
   * @returns the room the words take on the window, or null while they do not show
   */
  update(
    head: Head,
    landed: boolean,
    dt: number,
    read: boolean,
    keepOff: readonly Box[],
  ): Box | null {
    this.clock += dt;
    const striking = this.hit && landed;
    this.outer.enabled = striking;
    this.spikes.enabled = striking;
    const wave = 0.5 + 0.5 * Math.sin(this.clock * 2 * Math.PI * 1.4);
    const k = striking ? 1 + 0.12 * wave : 1;
    this.outer.getTransform().setLocalScale(new vec3(k, 1, k));
    if (striking) {
      burst(
        this.spikeSet,
        this.centre.add(new vec3(0, 2, 0)),
        vec3.right(),
        vec3.forward(),
        OUTER_RING_CM + 7,
        16,
        (this.clock * 1.1) % 1,
        4,
        this.text === "" ? null : towardsFeet(viewFrom(head, this.centre)),
      );
    }
    if (!landed || !read || this.text === "") {
      this.words.hide();
      return null;
    }
    // Below the rings as seen from the eyes.
    const view = viewFrom(head, this.centre);
    const cap = capAt(view.dist, RESULT_DEG);
    const drop = (this.hit ? OUTER_RING_CM + 12 : RING_CM + 6) + cap * 0.8;
    const wanted = this.centre.sub(view.up.uniformScale(drop));
    return standWords(this.words, head, this.text, this.color, wanted, RESULT_DEG, keepOff);
  }
}

export class SwingMarks {
  readonly root: SceneObject;
  private path: SceneObject;
  private spikes: SceneObject;
  private spikeSet = new SegmentSet(SPIKES);
  private pathTint: Tinted;
  private spikeTint: Tinted;
  private words: WorldLabel;
  private strikeAt: vec3 | null = null;
  private text = "";
  private clock = 0;
  private order: number;
  private column: SceneObject;
  private columnEdges: SceneObject;
  private columnTint: Tinted;
  private edgeTint: Tinted;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.root = child(parent, "SwingMarks");
    this.pathTint = seeThrough(base, 0.95);
    this.spikeTint = seeThrough(base, 1, 1, COLOR.alert);
    this.path = child(this.root, "SwingPath");
    this.spikes = child(this.root, "StrikeBurst");
    // Before the body, so the spikes burst out from behind the worker instead of across them.
    showMesh(this.spikes, this.spikeSet.getMesh(), this.spikeTint.material).setRenderOrder(
      order + 2,
    );
    this.order = order;
    this.column = child(this.root, "ColumnSeeThrough");
    this.columnEdges = child(this.root, "ColumnEdges");
    this.columnTint = seeThrough(base, 0.34, 1, COLOR.amber);
    oncePerPixel(this.columnTint.material, 7);
    this.edgeTint = seeThrough(base, 0.75, 1, COLOR.amber);
    this.words = new WorldLabel(this.root, "StrikeWords");
    this.root.enabled = false;
  }

  /** The corners (world) of the strike words while they show. */
  getOutlines(): vec3[][] {
    return outlinesOf([this.words]);
  }

  /**
   * @param point the swinging D-ring at `u` metres from under the anchor, local cm
   * @param strike where the column is struck, local cm, or null
   * @param words "Column strike", or the swing's own number when nothing is struck
   */
  set(plan: SwingPlan, point: (u: number) => vec3, strike: vec3 | null, words: string): void {
    this.strikeAt = strike;
    this.text = words;
    const m = new LineMesh();
    const end = plan.strikes ? plan.end : plan.r;
    const n = 40;
    const at = (i: number): vec3 => point(-plan.r + ((end + plan.r) * i) / n);
    for (let i = 0; i < n; i += 2) {
      m.addSegment(at(i), at(i + 1), 2.6);
    }
    // Arrow head where the path ends, pointing the way the ghost travels.
    const tip = at(n);
    const back = at(n - 3)
      .sub(tip)
      .normalize();
    const wing = back.cross(vec3.forward()).normalize();
    m.addSegment(tip, tip.add(back.uniformScale(18)).add(wing.uniformScale(10)), 3.4);
    m.addSegment(tip, tip.add(back.uniformScale(18)).sub(wing.uniformScale(10)), 3.4);
    this.pathTint.setColor(COLOR.amber);
    showMesh(this.path, m.build(), this.pathTint.material).setRenderOrder(this.order + 1);
  }

  /**
   * The struck column, seen through the roof: without it the ghost swings into
   * nothing, since the roof hides the real one.
   * @param foot the column's centre on the deck plane, local cm, or null
   */
  setColumn(foot: vec3 | null, radiusCm: number, depthCm: number): void {
    this.column.enabled = foot !== null;
    this.columnEdges.enabled = foot !== null;
    if (!foot) {
      return;
    }
    const fill = new LineMesh();
    fill.addCylinder(foot.x, foot.z, -depthCm, 0, radiusCm, 20);
    showMesh(this.column, fill.build(), this.columnTint.material).setRenderOrder(this.order);
    const edges = new LineMesh();
    for (const dx of [-radiusCm, radiusCm]) {
      edges.addSegment(
        new vec3(foot.x + dx, -depthCm, foot.z),
        new vec3(foot.x + dx, 0, foot.z),
        2,
      );
    }
    for (const y of [-depthCm, -depthCm * 0.66, -depthCm * 0.33, 0]) {
      edges.addRing(new vec3(foot.x, y, foot.z), vec3.up(), radiusCm, 1.6, 28);
    }
    showMesh(this.columnEdges, edges.build(), this.edgeTint.material).setRenderOrder(
      this.order + 1,
    );
  }

  /**
   * @param impact 0..1 while the ghost is held on the column, else -1
   * @param keepOff the room on the window the words must not take
   */
  update(
    head: Head,
    impact: number,
    wordsAt: vec3,
    dt: number,
    read: boolean,
    keepOff: readonly Box[],
  ): void {
    this.clock += dt;
    const struck = this.strikeAt !== null && impact >= 0;
    this.spikes.enabled = struck;
    let view: View;
    if (this.strikeAt) {
      view = viewFrom(head, this.strikeAt);
      if (struck) {
        burst(this.spikeSet, this.strikeAt, view.right, view.up, 14, 22, (impact * 2.2) % 1, 4);
      }
    }
    if (!read) {
      this.words.hide();
      return;
    }
    // The words stay up through the whole loop, so a single glance reads them.
    const color = this.strikeAt ? COLOR.alert : COLOR.amber;
    standWords(this.words, head, this.text, color, wordsAt, STRIKE_DEG, keepOff);
  }
}
