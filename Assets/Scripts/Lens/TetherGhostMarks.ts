/**
 * TetherGhostMarks: what the fall ghost lands on or hits. Plain module.
 *
 * Owns:
 * - FloorTarget: the ring at floor depth under the ghost (solid and see-through
 *   passes); when the fall hits, a pulsing double ring with short burst spikes;
 *   and the outcome in large words below it on screen ("Hits the floor") with
 *   its figure on a smaller second line.
 * - SwingMarks: one thin swing arc with a mark where it starts and an arrow
 *   along it; while watched, a quiet column seen through the roof from the
 *   level below up to the beam (a very faint wall with no lid, its two
 *   silhouette edges and two thin rings); a small burst at the point of
 *   contact only; and the "Column strike" words.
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
  readoutPlate,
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
/** The flash at the moment of contact: its length, seconds, and how far its ring runs out. */
const FLASH_SECONDS = 0.7;
const FLASH_REACH = 3.2;
const SPIKES = 14;
/** The strike's burst: few and short, round the point of contact only. */
const STRIKE_SPIKES = 8;
const STRIKE_INNER_CM = 4;
const STRIKE_SPIKE_CM = 9;
/** The swing arc's width, cm, and how far short of its end the arrow head sits, metres. */
const ARC_CM = 1.5;
const ARROW_SHORT_M = 0.5;
/** The column's silhouette edges as an angle at the eye, degrees, and its thin rings, cm. */
const EDGE_DEG = 0.2;
const COLUMN_RING_CM = 0.9;
/** Result words' cap height as an angle, degrees, and that of the figure under them. */
const RESULT_DEG = 1.55;
const DETAIL_DEG = 1.0;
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
  count: number = SPIKES,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * (i + 0.5)) / count;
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
  plate: Material,
): Box {
  const seen = seenFrom(head, wanted);
  const cap = capAt(seen.z, degrees);
  const width = wordsWidth(text, cap) / seen.z;
  const height = (LINE_BOX_CAPS * cap) / seen.z;
  const at = placeWords(seen.u, seen.v, width, height, keepOff);
  label.set(text, color);
  label.place(pointAt(head, at.u, at.v, seen.z), viewFrom(head, head.eye), cap, "center");
  label.setBacking(plate);
  return boxAround(
    [
      { u: at.u - width / 2, v: at.v - height / 2 },
      { u: at.u + width / 2, v: at.v + height / 2 },
    ],
    0.004,
  );
}

/**
 * Stands the result near `wanted`: large words with the figure on a smaller
 * line beneath, placed as one block, in the window and off `keepOff`.
 */
function standResult(
  big: WorldLabel,
  small: WorldLabel,
  head: Head,
  text: string,
  detail: string,
  color: vec4,
  wanted: vec3,
  keepOff: readonly Box[],
  plate: Material,
): Box {
  if (detail === "") {
    small.hide();
    return standWords(big, head, text, color, wanted, RESULT_DEG, keepOff, plate);
  }
  const seen = seenFrom(head, wanted);
  const cap = capAt(seen.z, RESULT_DEG);
  const under = capAt(seen.z, DETAIL_DEG);
  const width = Math.max(wordsWidth(text, cap), wordsWidth(detail, under)) / seen.z;
  const top = (LINE_BOX_CAPS * cap) / seen.z;
  const low = (LINE_BOX_CAPS * under) / seen.z;
  const height = top + low;
  // The block hangs from where the large words alone would have stood.
  const at = placeWords(seen.u, seen.v - low / 2, width, height, keepOff);
  const facing = viewFrom(head, head.eye);
  big.set(text, color);
  big.place(pointAt(head, at.u, at.v + height / 2 - top / 2, seen.z), facing, cap, "center");
  small.set(detail, COLOR.text);
  small.place(pointAt(head, at.u, at.v - height / 2 + low / 2, seen.z), facing, under, "center");
  big.setBacking(plate);
  small.setBacking(plate);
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
  private figure: WorldLabel;
  private centre: vec3 = vec3.zero();
  private hit = false;
  private clock = 0;
  private text = "";
  private detail = "";
  private flash: SceneObject;
  private flashDisc: SceneObject;
  private flashTint: Tinted;
  private discTint: Tinted;
  /** Seconds since contact, or past the flash's length. */
  private flashT = FLASH_SECONDS;
  private wasStriking = false;
  private color: vec4 = COLOR.ice;

  private readonly plate: Material;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.plate = readoutPlate(base);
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
    // The flash of contact: a ring that runs out over a bright disc, once.
    this.flashTint = seeThrough(base, 1, 1, COLOR.text);
    this.discTint = seeThrough(base, 0.7, 1, COLOR.alert);
    this.flash = child(this.root, "ContactRing");
    showMesh(this.flash, ringMesh(RING_CM, 7), this.flashTint.material).setRenderOrder(order + 2);
    this.flashDisc = child(this.root, "ContactDisc");
    const disc = new LineMesh();
    disc.addDisc(vec3.zero(), vec3.up(), RING_CM, 40);
    showMesh(this.flashDisc, disc.build(), this.discTint.material).setRenderOrder(order);
    this.flash.enabled = false;
    this.flashDisc.enabled = false;
    this.words = new WorldLabel(this.root, "ResultWords");
    this.figure = new WorldLabel(this.root, "ResultFigure");
  }

  /**
   * @param centre the point on the floor under the ghost, local cm
   * @param words the outcome in large letters, or "" for none
   * @param detail its figure, on a smaller line beneath, or ""
   */
  set(centre: vec3, color: vec4, hit: boolean, words: string, detail: string): void {
    this.centre = centre.add(new vec3(0, FLOOR_LIFT_CM, 0));
    this.hit = hit;
    this.text = words;
    this.detail = detail;
    this.color = color;
    this.tints.forEach((t) => t.setColor(color));
    [this.solid, this.ghost, this.outer].forEach((o) =>
      o.getTransform().setLocalPosition(this.centre),
    );
  }

  setFade(a: number): void {
    this.tints.forEach((t) => t.setFade(a));
  }

  /** Shows or hides the whole target (a swing does not land under the anchor). */
  setShown(shown: boolean): void {
    this.root.enabled = shown;
    if (!shown) this.hideWords();
  }

  private updateFlash(striking: boolean, dt: number): void {
    if (striking && !this.wasStriking) this.flashT = 0;
    this.wasStriking = striking;
    this.flashT = Math.min(FLASH_SECONDS, this.flashT + dt);
    const on = striking && this.flashT < FLASH_SECONDS;
    this.flash.enabled = on;
    this.flashDisc.enabled = on;
    if (!on) return;
    const k = this.flashT / FLASH_SECONDS;
    const out = 1 + (FLASH_REACH - 1) * (1 - (1 - k) * (1 - k));
    this.flash.getTransform().setLocalPosition(this.centre.add(new vec3(0, 3, 0)));
    this.flash.getTransform().setLocalScale(new vec3(out, 1, out));
    this.flashDisc.getTransform().setLocalPosition(this.centre.add(new vec3(0, 1, 0)));
    const wide = 1 + 1.1 * k;
    this.flashDisc.getTransform().setLocalScale(new vec3(wide, 1, wide));
    this.flashTint.setFade(1 - k);
    this.discTint.setFade((1 - k) * (1 - k));
  }

  private hideWords(): void {
    this.words.hide();
    this.figure.hide();
  }

  /** The corners (world) of the result words while they show. */
  getOutlines(): vec3[][] {
    return outlinesOf([this.words, this.figure]);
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
    this.updateFlash(striking, dt);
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
      this.hideWords();
      return null;
    }
    // Below the rings as seen from the eyes.
    const view = viewFrom(head, this.centre);
    const cap = capAt(view.dist, RESULT_DEG);
    const drop = (this.hit ? OUTER_RING_CM + 12 : RING_CM + 6) + cap * 0.8;
    const wanted = this.centre.sub(view.up.uniformScale(drop));
    const { words, figure, text, detail, color } = this;
    return standResult(words, figure, head, text, detail, color, wanted, keepOff, this.plate);
  }
}

export class SwingMarks {
  readonly root: SceneObject;
  private path: SceneObject;
  private spikes: SceneObject;
  private spikeSet = new SegmentSet(STRIKE_SPIKES);
  private pathTint: Tinted;
  private words: WorldLabel;
  private strikeAt: vec3 | null = null;
  private text = "";
  private order: number;
  private column: SceneObject;
  private columnFill: SceneObject;
  private columnRings: SceneObject;
  private columnTint: Tinted;
  private ringTint: Tinted;
  private edgeSet = new SegmentSet(4);
  /** The column's centre on the deck plane, its radius, depth and height above, cm; or null. */
  private post: { foot: vec3; radius: number; depth: number; above: number } | null = null;

  private readonly plate: Material;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.plate = readoutPlate(base);
    this.root = child(parent, "SwingMarks");
    this.order = order;
    this.pathTint = seeThrough(base, 0.9, 1, COLOR.amber);
    this.path = child(this.root, "SwingPath");
    this.spikes = child(this.root, "StrikeBurst");
    // Before the body, so the spikes burst out from behind the worker instead of across them.
    const spikeTint = seeThrough(base, 1, 1, COLOR.alert);
    showMesh(this.spikes, this.spikeSet.getMesh(), spikeTint.material).setRenderOrder(order + 3);
    this.column = child(this.root, "Column");
    this.columnFill = child(this.column, "ColumnSeeThrough");
    this.columnRings = child(this.column, "ColumnRings");
    // A grey steel body, so the column below the ledge reads as a solid thing.
    this.columnTint = seeThrough(base, 0.55, 1, new vec4(0.5, 0.55, 0.63, 1));
    oncePerPixel(this.columnTint.material, 7);
    this.ringTint = seeThrough(base, 0.6, 1, COLOR.amber);
    const edgeTint = seeThrough(base, 0.9, 1, COLOR.amber);
    showMesh(
      child(this.column, "ColumnEdges"),
      this.edgeSet.getMesh(),
      edgeTint.material,
    ).setRenderOrder(order + 1);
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
    const arc: vec3[] = [];
    for (let i = 0; i <= n; i++) arc.push(at(i));
    m.addPolyline(arc, ARC_CM);
    // A small ring where the swing starts, and one arrow head the way the worker travels.
    m.addRing(arc[0], vec3.forward(), 6, ARC_CM, 20);
    // Just short of the worker's reach, where it is seen beside the figure.
    const head = Math.round(n * Math.max(0.2, 1 - ARROW_SHORT_M / Math.max(0.1, end + plan.r)));
    const tip = arc[head];
    const back = arc[head - 2].sub(tip).normalize();
    const wing = back.cross(vec3.forward()).normalize();
    for (const s of [-1, 1]) {
      m.addSegment(tip, tip.add(back.uniformScale(12)).add(wing.uniformScale(7 * s)), ARC_CM * 1.3);
    }
    showMesh(this.path, m.build(), this.pathTint.material).setRenderOrder(this.order + 2);
  }

  /**
   * The struck column, seen through the roof: without it the ghost swings into
   * nothing, since the roof hides the real one.
   * @param foot the column's centre on the deck plane, local cm, or null
   * @param aboveCm how far it stands above the deck
   * @param contactY the height the worker meets it, local cm
   */
  setColumn(
    foot: vec3 | null,
    radiusCm: number,
    depthCm: number,
    aboveCm: number,
    contactY: number,
  ): void {
    this.post = foot ? { foot, radius: radiusCm, depth: depthCm, above: aboveCm } : null;
    if (!foot) {
      return;
    }
    // The wall only: a lid at deck level would read as a dark disc on top of the column.
    const fill = new LineMesh();
    fill.addTube(foot.x, foot.z, -depthCm, aboveCm, radiusCm, 20);
    showMesh(this.columnFill, fill.build(), this.columnTint.material).setRenderOrder(this.order);
    const rings = new LineMesh();
    for (const y of [-depthCm + 2, contactY]) {
      rings.addRing(new vec3(foot.x, y, foot.z), vec3.up(), radiusCm, COLUMN_RING_CM, 28);
    }
    showMesh(this.columnRings, rings.build(), this.ringTint.material).setRenderOrder(
      this.order + 1,
    );
  }

  /**
   * @param impact 0..1 while the ghost is held on the column, else -1
   * @param read the wearer is watching: the quiet column and the words show
   * @param keepOff the room on the window the words must not take
   */
  update(head: Head, impact: number, wordsAt: vec3, read: boolean, keepOff: readonly Box[]): void {
    const struck = this.strikeAt !== null && impact >= 0;
    this.spikes.enabled = struck;
    if (this.strikeAt && struck) {
      const view = viewFrom(head, this.strikeAt);
      burst(
        this.spikeSet,
        this.strikeAt,
        view.right,
        view.up,
        STRIKE_INNER_CM,
        STRIKE_SPIKE_CM,
        (impact * 2.2) % 1,
        2.4,
        null,
        STRIKE_SPIKES,
      );
    }
    // Not watched, the site's own marked column stands for it.
    this.column.enabled = read && this.post !== null;
    if (this.column.enabled) {
      this.drawEdges(head);
    }
    if (!read) {
      this.words.hide();
      return;
    }
    // The words stay up through the whole loop, so a single glance reads them.
    const color = this.strikeAt ? COLOR.alert : COLOR.amber;
    const clear = keepOff.concat(this.columnBoxes(head));
    standWords(this.words, head, this.text, color, wordsAt, STRIKE_DEG, clear, this.plate);
  }

  /** The room the quiet column takes on the window, in short lengths. */
  private columnBoxes(head: Head): Box[] {
    const p = this.post;
    if (!p) {
      return [];
    }
    const out: Box[] = [];
    // Below the deck and above it.
    for (const reach of [-p.depth, p.above]) {
      for (let k = 0; k < 8; k++) {
        const ends = [k / 8, (k + 1) / 8].map((f) =>
          seenFrom(head, p.foot.add(new vec3(0, reach * f, 0))),
        );
        if (ends.every((q) => q.z > 20)) out.push(boxAround(ends, p.radius / ends[0].z));
      }
    }
    return out;
  }

  /** The column's two silhouette edges as the eyes see it. */
  private drawEdges(head: Head): void {
    const p = this.post as { foot: vec3; radius: number; depth: number; above: number };
    const middle = p.foot.add(new vec3(0, -p.depth / 2, 0));
    const to = head.eye.sub(middle);
    const flat = new vec3(to.x, 0, to.z);
    const side = flat.length > 1 ? vec3.up().cross(flat).normalize() : viewFrom(head, middle).right;
    // Below and above the deck apart, so each keeps its own width on screen.
    const spans: [number, number][] = [
      [-p.depth, 0],
      [0, p.above],
    ];
    spans.forEach(([low, high], k) => {
      const at = p.foot.add(new vec3(0, (low + high) / 2, 0));
      const width = at.distance(head.eye) * Math.tan((EDGE_DEG * Math.PI) / 180);
      [-1, 1].forEach((s, i) => {
        const x = p.foot.add(side.uniformScale(p.radius * s));
        this.edgeSet.set(k * 2 + i, x.add(new vec3(0, low, 0)), x.add(new vec3(0, high, 0)), width);
      });
    });
    this.edgeSet.commit();
  }
}
