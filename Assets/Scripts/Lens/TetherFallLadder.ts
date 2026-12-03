/**
 * TetherFallLadder: the measured fall ladder beside the ghost. Plain module.
 *
 * Owns: one coloured bar per piece of the fall from deck level down (then the
 * spare, or the shortfall below the floor), a tick at every join and at the
 * floor, the rated free-fall limit, and a two-line label per segment with a
 * leader line. Bars and ticks keep one thin width on screen however near the
 * eyes they come. Labels face the wearer and are placed on the window
 * (TetherScreenLayout) so they stay inside it and never lie on each other,
 * the worker or the result words; a label seen against the roof's bright paint
 * gets a dark backing. Bars are revealed as the ghost falls past
 * them. Drawn without depth, so the roof never hides it.
 * Must not: compute any length; the bars and words come from the caller.
 */
import { LadderBar } from "./TetherGhostLayout";
import { Box, LabelSpot, placeLabels } from "./TetherScreenLayout";
import { SegmentSet, showMesh } from "./TetherGeom";
import { Tinted, seeThrough } from "./TetherGhostBody";
import {
  Head,
  LINE_BOX_CAPS,
  WorldLabel,
  capAt,
  outlinesOf,
  pointAt,
  seenFrom,
  viewFrom,
  wordsWidth,
} from "./TetherWorldLabel";
import { COLOR, child, flatMaterial } from "./TetherTheme";

const BAR_SLOTS = 10;
const LABEL_SLOTS = 8;
const TICK_SLOTS = BAR_SLOTS + 2;
/** Widths and half lengths as angles at the eye, degrees: the same on screen near or far. */
const BAR_DEG = 0.42;
const TICK_DEG = 0.11;
const TICK_HALF_DEG = 0.5;
const FLOOR_DEG = 0.2;
const FLOOR_HALF_DEG = 1.4;
const LIMIT_DEG = 0.24;
const LIMIT_HALF_DEG = 1.9;
/** How far the floor and limit marks reach on the side the labels stand, degrees. */
const MARK_OUTER_DEG = 0.45;
/** Label cap height as an angle, degrees. */
const CAP_DEG = 0.72;
/** Space between a bar and its label, degrees. */
const GAP_DEG = 0.75;

const tan = (deg: number): number => Math.tan((deg * Math.PI) / 180);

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
  /** Depth below the deck the label belongs to, metres, and how far up and down it may slide. */
  depth: number;
  from: number;
  to: number;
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

/** Where the ladder's labels may go. */
export interface LadderRoom {
  window: Box;
  keepOff: readonly Box[];
  side: 1 | -1;
  /** True where a point (local) is seen against the roof's bright paint. */
  onPaint: (p: vec3) => boolean;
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
  private spots: LabelSpot[] = [];
  private line: [vec3, vec3] | null = null;
  private backing: Material;

  constructor(parent: SceneObject, base: Material, order: number) {
    this.root = child(parent, "FallLadder");
    this.backing = flatMaterial(base, new vec4(0, 0, 0, 0.78), true);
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
    this.spots = [];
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

  /** The ladder's own line, world, from deck level down; null while it is not shown. */
  getLine(): vec3[] | null {
    if (!this.line || !this.root.isEnabledInHierarchy) {
      return null;
    }
    const toWorld = this.root.getTransform().getWorldTransform();
    return this.line.map((p) => toWorld.multiplyPoint(p));
  }

  /** The label texts showing, top to bottom (for tests). */
  getLabels(): string[] {
    return this.data ? this.data.labels.map((l) => l.text) : [];
  }

  /**
   * Lays the ladder out for this frame.
   * @param foot the point on the deck plane the ladder hangs from, local cm
   * @param head the wearer's head, local
   * @param revealM depth the ghost has reached, metres (Infinity when at rest)
   * @param room where the labels may go: the window, what to keep off, the
   * side of their bars they take when both are free (1 right, -1 left), and
   * whether a point of a label is seen against bright paint
   */
  update(foot: vec3, head: Head, revealM: number, room: LadderRoom): void {
    const data = this.data;
    if (!data) {
      return;
    }
    const at = (depthM: number): vec3 => foot.add(new vec3(0, -depthM * 100, 0));
    this.line = [at(0), at(data.floorDepth)];
    const sized = (p: vec3, deg: number): number => Math.max(0.5, p.distance(head.eye) * tan(deg));
    const across = viewFrom(head, foot).right;
    const none = vec3.zero();
    let tick = 0;
    const addTick = (depthM: number): void => {
      if (tick < TICK_SLOTS) {
        const p = at(depthM);
        const half = across.uniformScale(sized(p, TICK_HALF_DEG));
        this.ticks.set(tick++, p.sub(half), p.add(half), sized(p, TICK_DEG));
      }
    };
    this.bars.forEach((b, i) => {
      const bar = i < data.bars.length ? data.bars[i] : null;
      const shown = bar !== null && revealM > bar.top + 0.03;
      b.obj.enabled = shown;
      if (!bar || !shown) {
        return;
      }
      const top = at(bar.top);
      const end = at(Math.min(bar.bottom, revealM));
      // A gap at each join, in proportion to the bar there.
      const join = sized(end, BAR_DEG) * 0.45;
      const from = top.add(new vec3(0, -join, 0));
      const to = end.add(new vec3(0, join, 0));
      b.set.set(0, from, to.y < from.y ? to : from, sized(from, BAR_DEG), sized(to, BAR_DEG));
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
    // The floor and the limit reach towards the worker and stop short of the labels.
    const mark = (set: SegmentSet, depthM: number, half: number, width: number): void => {
      const p = at(depthM);
      const out = across.uniformScale(room.side);
      set.set(
        0,
        p.sub(out.uniformScale(sized(p, half))),
        p.add(out.uniformScale(sized(p, MARK_OUTER_DEG))),
        sized(p, width),
      );
    };
    mark(this.floorTick, data.floorDepth, FLOOR_HALF_DEG, FLOOR_DEG);
    this.floorTick.commit();
    if (data.limit !== null && revealM >= data.limit) {
      mark(this.limitTick, data.limit, LIMIT_HALF_DEG, LIMIT_DEG);
    } else {
      this.limitTick.set(0, none, none, 0);
    }
    this.limitTick.commit();
    this.layLabels(at, head, revealM, room);
  }

  /** Each label beside its own bar, placed on the window. */
  private layLabels(
    at: (depthM: number) => vec3,
    head: Head,
    revealM: number,
    room: LadderRoom,
  ): void {
    const data = this.data as LadderData;
    const list = data.labels.slice(0, LABEL_SLOTS);
    // All the labels stand at one depth, so their sizes on the window are one size.
    const depth = seenFrom(head, at(data.floorDepth * 0.6)).z;
    const cap = capAt(depth, CAP_DEG);
    const texts = list.map((l) => fold(l.text));
    const points = list.map((l) => seenFrom(head, at(l.depth)));
    // The ladder is a straight line on the window, from the deck to the floor.
    const top = seenFrom(head, at(0));
    const end = seenFrom(head, at(data.floorDepth));
    const slope = Math.abs(top.v - end.v) > 1e-4 ? (top.u - end.u) / (top.v - end.v) : 0;
    const rail = (v: number): number =>
      end.u + slope * (Math.max(end.v, Math.min(top.v, v)) - end.v);
    const wishes = list.map((l, i) => {
      const ends = [seenFrom(head, at(l.from)).v, seenFrom(head, at(l.to)).v];
      return {
        u: points[i].u,
        v: points[i].v,
        width: wordsWidth(texts[i], cap) / depth,
        height: (2 * LINE_BOX_CAPS * cap + 0.35 * cap) / depth,
        low: Math.min(...ends),
        high: Math.max(...ends),
      };
    });
    this.spots = placeLabels(wishes, {
      window: room.window,
      keepOff: room.keepOff,
      gap: tan(GAP_DEG),
      side: room.side,
      rail,
      previous: this.spots,
    });
    const spots = this.spots;
    const view = viewFrom(head, head.eye);
    const none = vec3.zero();
    for (let i = 0; i < LABEL_SLOTS; i++) {
      const l = i < list.length ? list[i] : null;
      if (!l || revealM < l.depth) {
        this.labels[i].hide();
        this.leaders.set(i, none, none, 0);
        continue;
      }
      const spot = spots[i];
      const right = spot.side > 0;
      const edge = right ? spot.left : spot.left + wishes[i].width;
      this.labels[i].set(texts[i], KIND_COLOR[l.kind] ?? COLOR.text);
      this.labels[i].place(pointAt(head, edge, spot.v, depth), view, cap, right ? "left" : "right");
      const half = wishes[i].height / 2;
      const painted = [
        spot.left,
        spot.left + wishes[i].width / 2,
        spot.left + wishes[i].width,
      ].some((u) =>
        [spot.v - half, spot.v, spot.v + half].some((v) =>
          room.onPaint(pointAt(head, u, v, depth)),
        ),
      );
      this.labels[i].setBacking(painted ? this.backing : null);
      const out = right ? 1 : -1;
      this.leaders.set(
        i,
        pointAt(head, rail(spot.from) + out * tan(BAR_DEG * 0.7), spot.from, depth),
        pointAt(head, edge - out * tan(0.2), spot.v, depth),
        depth * tan(0.07),
      );
    }
    this.leaders.commit();
  }
}
