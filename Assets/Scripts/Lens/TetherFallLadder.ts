/**
 * TetherFallLadder: the measured fall ladder beside the ghost. Plain module.
 *
 * Owns: one coloured bar per piece of the fall from deck level down (then the
 * spare, or the shortfall below the floor), a tick at every join and at the
 * floor, the rated free-fall limit, and a label per segment with a leader
 * line. A label stands between the ghost and its bar where there is room, else
 * beyond the bar. Labels face the wearer and are spread so they never overlap. Bars are
 * revealed as the ghost falls past them. Drawn without depth, so the roof
 * never hides it.
 * Must not: compute any length; the bars and words come from the caller.
 */
import { LadderBar } from "./TetherGhostLayout";
import { spreadLabels } from "./TetherScreenLayout";
import { SegmentSet, showMesh } from "./TetherGeom";
import { Tinted, seeThrough } from "./TetherGhostBody";
import { Head, WorldLabel, capAt, outlinesOf, viewFrom, widthOf } from "./TetherWorldLabel";
import { COLOR, child } from "./TetherTheme";

const BAR_SLOTS = 10;
const LABEL_SLOTS = 8;
const TICK_SLOTS = BAR_SLOTS + 2;
const BAR_CM = 4.5;
/** Gap left at each join between bars, cm. */
const JOIN_CM = 3;
/** Label cap height as an angle, degrees. */
const CAP_DEG = 0.85;
/** Line spacing of the labels, in cap heights. */
const LINE_CAPS = 1.8;
/** Half the width kept clear for the ghost between its middle and a label, cm. */
const GHOST_CLEAR_CM = 50;
/** Half the width of the glasses' window a label should stay inside, degrees. */
const WINDOW_HALF_DEG = 14.5;

/** A colour for each kind of bar. */
const KIND_COLOR: { [kind: string]: vec4 } = {
  freeFall: COLOR.ice,
  deceleration: new vec4(0.5, 0.68, 1, 1),
  stretch: COLOR.text,
  swing: new vec4(0.85, 0.66, 1, 1),
  margin: new vec4(1, 0.9, 0.5, 1),
  spare: COLOR.mint,
  over: COLOR.amber,
  short: COLOR.alert,
};

export interface LadderLabel {
  /** Depth below the deck the label belongs to, metres. */
  depth: number;
  text: string;
  kind: string;
}

export interface LadderData {
  bars: LadderBar[];
  labels: LadderLabel[];
  /** A rated limit drawn as a tick across the ladder, metres below the deck. */
  limit: number | null;
  floorDepth: number;
}

/** "Free fall 1.83 m" on two lines: the words, then the number with its unit. */
function fold(text: string): string {
  return text.replace(/ (?=\d+\.\d+ m$)/, "\n");
}

export class FallLadder {
  readonly root: SceneObject;
  private bars: { obj: SceneObject; set: SegmentSet; tint: Tinted }[] = [];
  private ticks: SegmentSet;
  private floorTick: SegmentSet;
  private limitTick: SegmentSet;
  private leaders: SegmentSet;
  private labels: WorldLabel[] = [];
  private data: LadderData | null = null;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.root = child(parent, "FallLadder");
    const line = (name: string, n: number, color: vec4, alpha: number, o: number): SegmentSet => {
      const set = new SegmentSet(n);
      const t = seeThrough(base, alpha, 1, color);
      showMesh(child(this.root, name), set.getMesh(), t.material).setRenderOrder(o);
      return set;
    };
    for (let i = 0; i < BAR_SLOTS; i++) {
      const set = new SegmentSet(1);
      const tint = seeThrough(base, 1);
      const obj = child(this.root, "Bar" + i);
      showMesh(obj, set.getMesh(), tint.material).setRenderOrder(order);
      this.bars.push({ obj, set, tint });
    }
    this.ticks = line("Ticks", TICK_SLOTS, COLOR.text, 0.9, order);
    this.floorTick = line("FloorTick", 1, COLOR.text, 1, order);
    this.limitTick = line("LimitTick", 1, COLOR.alert, 1, order);
    this.leaders = line("Leaders", LABEL_SLOTS, COLOR.text, 0.55, order);
    for (let i = 0; i < LABEL_SLOTS; i++) {
      this.labels.push(new WorldLabel(this.root, "LadderLabel" + i));
    }
  }

  setData(data: LadderData | null): void {
    this.data = data;
    this.root.enabled = data !== null;
    if (!data) {
      this.labels.forEach((l) => l.hide());
      return;
    }
    this.bars.forEach((b, i) => {
      const bar = i < data.bars.length ? data.bars[i] : null;
      if (bar) {
        b.tint.setColor(KIND_COLOR[bar.kind] ?? COLOR.text);
      }
    });
  }

  /** Shows or hides a ladder that has data. */
  setShown(shown: boolean): void {
    this.root.enabled = shown && this.data !== null;
  }

  /** The corners (world) of each label showing. */
  getOutlines(): vec3[][] {
    return outlinesOf(this.labels);
  }

  /** The label texts showing, top to bottom (for tests). */
  getLabels(): string[] {
    return this.data ? this.data.labels.map((l) => l.text) : [];
  }

  /**
   * Lays the ladder out for this frame.
   * @param foot the point on the deck plane the ladder hangs from, local cm
   * @param ghost the ghost's middle, local cm: labels keep clear of it
   * @param head the wearer's head, local
   * @param revealM depth the ghost has reached, metres (Infinity when at rest)
   */
  update(foot: vec3, ghost: vec3, head: Head, revealM: number): void {
    const data = this.data;
    if (!data) {
      return;
    }
    const at = (depthM: number): vec3 => foot.add(new vec3(0, -depthM * 100, 0));
    const none = vec3.zero();
    const x = (dx: number): vec3 => new vec3(dx, 0, 0);
    let tick = 0;
    const addTick = (depthM: number): void => {
      if (tick < TICK_SLOTS) {
        this.ticks.set(tick++, at(depthM).add(x(-8)), at(depthM).add(x(8)), 1);
      }
    };
    this.bars.forEach((b, i) => {
      const bar = i < data.bars.length ? data.bars[i] : null;
      const shown = bar !== null && revealM > bar.top + JOIN_CM / 100;
      b.obj.enabled = shown;
      if (!bar || !shown) {
        return;
      }
      const top = at(bar.top).add(new vec3(0, -JOIN_CM / 2, 0));
      const bottom = at(Math.min(bar.bottom, revealM)).add(new vec3(0, JOIN_CM / 2, 0));
      b.set.set(0, top, bottom.y < top.y ? bottom : top, BAR_CM);
      b.set.commit();
      addTick(bar.top);
      if (revealM >= bar.bottom) {
        addTick(bar.bottom);
      }
    });
    for (; tick < TICK_SLOTS; tick++) {
      this.ticks.set(tick, none, none, 0);
    }
    this.ticks.commit();
    const floor = at(data.floorDepth);
    this.floorTick.set(0, floor.add(x(-16)), floor.add(x(16)), 2);
    this.floorTick.commit();
    const limited = data.limit !== null && revealM >= data.limit;
    if (limited) {
      const l = at(data.limit as number);
      this.limitTick.set(0, l.add(x(-28)), l.add(x(7)), 3);
    } else {
      this.limitTick.set(0, none, none, 0);
    }
    this.limitTick.commit();
    this.layLabels(at, ghost, head, revealM);
  }

  /** Each label beside its own bar, the rows spread apart on screen. */
  private layLabels(at: (depthM: number) => vec3, ghost: vec3, head: Head, revealM: number): void {
    const data = this.data as LadderData;
    const ref = at(data.floorDepth / 2);
    const view = viewFrom(head, ref);
    const cap = capAt(view.dist, CAP_DEG);
    // Each point as seen on the plane through `ref` square to the gaze.
    const onScreen = (p: vec3): { u: number; v: number } => {
      const ray = p.sub(head.eye);
      const k = ref.sub(head.eye).dot(view.toEye) / Math.min(-1e-3, ray.dot(view.toEye));
      const q = head.eye.add(ray.uniformScale(k)).sub(ref);
      return { u: q.dot(view.right), v: q.dot(view.up) };
    };
    const middle = onScreen(ghost).u;
    const side = middle <= 0 ? 1 : -1;
    const flat = data.labels.slice(0, LABEL_SLOTS).map((l) => onScreen(at(l.depth)));
    const gap = cap * 1.5;
    // Where the gaze meets the plane, and how far the window reaches either side of it.
    const gaze = onScreen(head.eye.sub(head.back.uniformScale(100))).u;
    const half = view.dist * Math.tan((WINDOW_HALF_DEG * Math.PI) / 180);
    const placed = data.labels.slice(0, LABEL_SLOTS).map((l, i) => {
      // Between the ghost and the bar when the words fit there, else on the far side;
      // folded onto two lines when they would run out of the window.
      const room = (flat[i].u - middle) * side - GHOST_CLEAR_CM - gap;
      const out = room >= widthOf(l.text, cap) ? -side : side;
      const start = flat[i].u + out * gap;
      const over = (start + out * widthOf(l.text, cap) - gaze) * out > half;
      return { out, start, text: over ? fold(l.text) : l.text };
    });
    const tall = placed.some((p) => p.text.indexOf("\n") >= 0);
    const rows = spreadLabels(
      flat.map((f) => f.v),
      cap * (tall ? LINE_CAPS * 1.7 : LINE_CAPS),
    );
    const none = vec3.zero();
    const onPlane = (u: number, v: number): vec3 =>
      ref.add(view.right.uniformScale(u)).add(view.up.uniformScale(v));
    for (let i = 0; i < LABEL_SLOTS; i++) {
      const l = i < data.labels.length ? data.labels[i] : null;
      if (!l || revealM < l.depth) {
        this.labels[i].hide();
        this.leaders.set(i, none, none, 0);
        continue;
      }
      const { out, start, text } = placed[i];
      this.labels[i].set(text, KIND_COLOR[l.kind] ?? COLOR.text);
      this.labels[i].place(onPlane(start, rows[i]), view, cap, out > 0 ? "left" : "right");
      this.leaders.set(
        i,
        onPlane(flat[i].u + out * BAR_CM * 0.8, flat[i].v),
        onPlane(start - out * cap * 0.35, rows[i]),
        0.6,
      );
    }
    this.leaders.commit();
  }
}
