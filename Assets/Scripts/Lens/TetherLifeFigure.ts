/**
 * TetherLifeFigure: the full-size fall ghost below the edge
 * (docs/overnight/SPEC-1).
 *
 * Owns: the worker where the core says (under the anchor, a body depth out
 * from the edge), seen through the roof (TetherGhostBody): hanging in the
 * harness, or buckling onto the level below when it hits (TetherGhostPose,
 * the soles never below that level); the rope from the anchor into the back
 * D-ring, never wider on screen than a thin line, cut to a short stub while the
 * ghost is watched so nothing crosses it (from a ring on the deck a faint thin
 * line still shows where it really comes from); the measured ladder beside it
 * (TetherFallLadder); the floor target and the result words with their figure
 * (TetherGhostMarks); the fall played from the core's keyframes, and again the
 * first time the wearer looks down at one they have not seen; the rise when a
 * fix lifts the fall clear of the level below; and, for a swing hazard, the
 * ghost swinging along the edge into the column on a loop. Mint when clear,
 * amber when failing, red-orange when it hits. Whether the wearer is watching
 * it (TetherScreenLayout.watchStep). Whenever any part of the body is within
 * `nearFadeM` of the eyes it fades out (so it never fills the view at the start
 * of the fall); and when it is not watched and lies well off the gaze, or to
 * one side, it fades out too, so no fragment of it is cut across the window's
 * edge. Everything
 * draws after the site and before the interface.
 * Inputs: flat material, camera (rope eye gap, near fade, facing the labels).
 * Lives under SiteRoot. Must not: compute a fall-arrest number (it all comes
 * from Core through TetherMain).
 */
import { DEMO_ANCHOR_HEIGHTS, FallKeyframe, Vec2, vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { SegmentSet, showMesh, splitAroundPoint } from "./TetherGeom";
import { GHOST_ORDER, GhostBody, Tinted, depthSolid, seeThrough } from "./TetherGhostBody";
import {
  GhostPose,
  HANG_DROP_CM,
  LANDING_DROP_CM,
  STRIKE_DROP_CM,
  ghostPose,
} from "./TetherGhostPose";
import { SwingPlan, ladderBars, planSwing, swingAt, swingRise } from "./TetherGhostLayout";
import { FallLadder, LadderLabel } from "./TetherFallLadder";
import { FloorTarget, SwingMarks } from "./TetherGhostMarks";
import { Head, seenFrom, viewFrom } from "./TetherWorldLabel";
import {
  Box,
  WINDOW,
  angleBetweenDeg,
  boxAround,
  pitchDownDeg,
  watchStep,
} from "./TetherScreenLayout";
import { COLOR, child, easeInOut } from "./TetherTheme";

/** What the core's result means for the ghost; every length is the core's. */
export interface GhostOutcome {
  /** A check failed. */
  failing: boolean;
  /** The fall reaches the floor. */
  hits: boolean;
  /** The measured ladder from deck level down, or null for none. */
  ladder: {
    segments: { key: string; metres: number; text: string }[];
    /** The rated free-fall limit, or null. */
    limit: { metres: number; text: string } | null;
  } | null;
  /** The outcome in large words at the floor ("Hits the floor"), or "". */
  words: string;
  /** The figure under those words ("Needs 0.81 m more room"), or "". */
  detail: string;
  /** A swing hazard: the ghost swings along the edge instead of falling. */
  swing: {
    /** Swing radius and swing drop from the core, metres. */
    r: number;
    drop: number;
    /** Distance from under the anchor to the column's face, metres, or null. */
    reach: number | null;
    /** +1 or -1: the way along the edge the column (or the swing) lies. */
    side: number;
    /** The column struck (deck plane, metres), or null. */
    column: { position: Vec2; radius: number } | null;
    words: string;
  } | null;
}

/** Looking down at the ghost more steeply than this, the ladder moves away to stand upright. */
const STEEP_FROM_DEG = 66;
const STEEP_SPAN_DEG = 10;
const STEEP_FARTHER_CM = 35;
/** The ladder moves to the other side once the ghost is this far off the middle (window units). */
const LADDER_FLIP = 0.07;
/** The drawn figure's half width, so its side meets the column's face, metres. */
const HALF_BODY_M = 0.3;
/** The whole rope is drawn in lengths of about this, cm, up to this many. */
const ROPE_PIECE_CM = 8;
const ROPE_SEGMENTS = 48;
/** The length of rope left into the D-ring while the ghost is watched, cm. */
const STUB_CM = 55;
/** The rope is never drawn wider than this angle at the eyes, degrees. */
const ROPE_MAX_DEG = 0.28;
/** The faint line from a ring on the deck: its width as an angle, degrees, and its opacity. */
const RING_LINE_DEG = 0.13;
const RING_LINE_ALPHA = 0.7;
/** While the fall is not watched, the rope seen through the roof is this much fainter. */
const UNWATCHED_ROPE = 0.55;
/** Where the roof's yellow edge stripe lies: its height and span onto the deck, local cm. */
const STRIPE_Y = 3.5;
const STRIPE_Z: [number, number] = [-5, 20];
/** The figure's thickness about its joints, for the near fade, cm. */
const JOINT_CM = 14;

/** A fall first looked at before this fraction of its length counts as seen; later, it plays again. */
const SEEN_BY = 0.3;
/**
 * An unwatched result fades out once all of it is this far off the gaze, or the
 * figure's middle is this far to one side (it would hang cut over the window's
 * edge or corner), degrees; each comes back under the second figure.
 */
const ASIDE_OFF_DEG: [number, number] = [27, 25];
const ASIDE_SIDE_DEG: [number, number] = [16.5, 14.5];

/** The width, cm, that spans `degrees` at the eyes for something at `at`. */
function angleCm(eye: vec3, at: vec3, degrees: number): number {
  return eye.distance(at) * Math.tan((degrees * Math.PI) / 180);
}

@component
export class TetherLifeFigure extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherLifeFigure – the full-size fall ghost</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material for the ghost, rope, ladder and floor target")
  unlitMaterial: Material;

  @input
  @allowUndefined
  @hint("The camera (head): the rope leaves a gap round the eyes and the labels face them")
  cameraObject: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("How far out from the deck face the ghost hangs, metres (body depth)")
  outFromEdgeM: number = 0.35;

  @input
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("How far out from the deck face the swing is drawn, metres (the column stands on the edge)")
  swingOutM: number = 0.22;

  @input
  @widget(new SliderWidget(0.2, 1, 0.05))
  @hint("The measured ladder stands this far to one side of the ghost, metres")
  ladderSideM: number = 0.62;

  @input
  @widget(new SliderWidget(1, 5, 0.1))
  @hint("Seconds for one loop of the swing")
  swingSeconds: number = 2.4;

  @input
  @widget(new SliderWidget(0.1, 2, 0.05))
  @hint("Seconds for the ghost to move to a new result")
  moveSeconds: number = 0.6;

  @input
  @widget(new SliderWidget(1, 5, 0.1))
  @hint("Length of the slow-motion fall, seconds (presentation only)")
  fallSeconds: number = 2.7;

  @input
  @widget(new SliderWidget(0.3, 3, 0.1))
  @hint("Length of the rise when a fix lifts the fall clear, seconds")
  riseSeconds: number = 1.0;

  @input
  @widget(new SliderWidget(0, 120, 1))
  @hint("Rope gap around the eyes, cm")
  eyeClearanceCm: number = 80;

  @input
  @widget(new SliderWidget(0.5, 3, 0.1))
  @hint("Fade the body out while any part of it is closer than this to the eyes, metres")
  nearFadeM: number = 1.2;

  @input
  @widget(new SliderWidget(0.05, 1, 0.05))
  @hint("Seconds the near fade takes")
  fadeSeconds: number = 0.2;
  @ui.group_end
  private root: SceneObject | null = null;
  private body: GhostBody | null = null;
  private ladder: FallLadder | null = null;
  private floor: FloorTarget | null = null;
  private swingMarks: SwingMarks | null = null;
  private rope: { set: SegmentSet; tint: Tinted; width: number; stub: number }[] = [];
  private ropeVisual: RenderMeshVisual | null = null;
  private stubEdge: { rmv: RenderMeshVisual; tint: Tinted } | null = null;
  private seeThroughRope: Tinted | null = null;
  private ringLine: { set: SegmentSet; tint: Tinted; obj: SceneObject } | null = null;
  /** The ring on the deck the rope comes from (local cm), or null for an anchor aloft. */
  private ringFrom: vec3 | null = null;
  private outcome: GhostOutcome | null = null;
  private plan: SwingPlan | null = null;
  private fromDepth = 0;
  private shownDepth = 0;
  private targetDepth = 0;
  private moveT = 1;
  private rest: Vec2 = vec2(0, 0);
  private anchorLocal: vec3 = vec3.zero();
  private floorDepth = 3;
  private visible = false;
  private held = false;
  private fall: FallKeyframe[] = [];
  private fallT = 1;
  private clipSeconds = 2.7;
  private rising = false;
  /** The clip now running or finished has not been looked at yet. */
  private unseen = false;
  /** The whole result lies well off the gaze. */
  private aside = false;
  private spectator = false;
  /** Film staging (TetherFilm): figure away, blocks of the measure built (null: all), words. */
  private staged: { hidden: boolean; blocks: number | null; words: boolean } = {
    hidden: false,
    blocks: null,
    words: true,
  };
  private out = 1;
  private fade = 1;
  private near = false;
  private freezeAt = -1;
  private swingClock = 0;
  private impact = -1;
  private dRingAt: vec3 = vec3.zero();
  /** The two ends of the rope now drawn, local cm. */
  private ropeEnds: [vec3, vec3] | null = null;
  private toneDrawn: vec4 | null = null;
  /** Points of the result the wearer may be looking at, local cm; they do not move with the fall. */
  private focus: vec3[] = [];
  private watched = false;
  private behind: ((p: vec3) => boolean) | null = null;
  private hang: GhostPose = ghostPose("hang", HANG_DROP_CM);
  private landed: GhostPose | null = null;
  /** The side of the screen the ladder stands on: 1 right of the ghost, -1 left. */
  private ladderSide: 1 | -1 = 1;

  onAwake(): void {
    if (this.unlitMaterial) {
      this.build();
    }
    this.setVisible(false);
    this.createEvent("UpdateEvent").bind(() => this.tick());
    this.createEvent("LateUpdateEvent").bind(() => this.draw());
  }

  /** DEBUG staging: hold the fall, or the swing's loop, at a fraction of its length. */
  debugFreeze(at: number): void {
    this.freezeAt = Math.max(0, Math.min(1, at));
  }

  /**
   * Plays the fall (the core's keyframes): step off, free fall, deceleration,
   * rest. A swing starts its loop again.
   */
  playFall(keys: FallKeyframe[]): void {
    this.rising = false;
    this.startClip(keys, this.fallSeconds);
  }

  /** A fix: lifts the ghost from the old feet depth to the new one, both the core's, metres. */
  playRise(fromFeetM: number, toFeetM: number): void {
    this.startClip(
      [
        { key: "rise", at: 0, feetDepth: fromFeetM, out: 1 },
        { key: "rest", at: 1, feetDepth: toFeetM, out: 1 },
      ],
      this.riseSeconds,
    );
    this.rising = true;
  }

  /** True while a fix is lifting the ghost for the first time (no verdict to show yet). */
  isRising(): boolean {
    return this.rising && this.fallT < 1;
  }

  /** True while the fall or the rise is running. */
  isPlaying(): boolean {
    return this.visible && !this.isSwinging() && this.fallT < 1;
  }

  /** True once a fall or rise has played to its end, so it can be asked for again. */
  canReplay(): boolean {
    return this.isDrawn() && !this.isSwinging() && this.fall.length >= 2 && this.fallT >= 1;
  }

  /** The feet depth drawn now, metres below the deck. */
  getShownFeetDepthM(): number {
    return this.shownDepth;
  }

  private startClip(keys: FallKeyframe[], seconds: number): void {
    this.swingClock = 0;
    if (keys.length < 2) {
      return;
    }
    this.fall = keys;
    this.clipSeconds = seconds;
    this.unseen = true;
    this.rewind();
  }

  private rewind(): void {
    this.fallT = 0;
    this.moveT = 1;
    this.shownDepth = this.fall[0].feetDepth;
    this.out = this.fall[0].out;
  }

  /** A fall that ran while the wearer was looking elsewhere plays again when they look down at it. */
  private showOnFirstLook(): void {
    if (!this.watched || !this.unseen || this.freezeAt >= 0) {
      return;
    }
    this.unseen = false;
    if (this.fallT > SEEN_BY && !this.isSwinging() && this.fall.length >= 2) {
      this.rising = false;
      this.rewind();
    }
  }

  /** What the result means for the ghost; call before setTarget. */
  setOutcome(outcome: GhostOutcome): void {
    const wasSwinging = this.isSwinging();
    this.outcome = outcome;
    this.toneDrawn = null;
    const s = outcome.swing;
    this.plan = s ? planSwing(s.r, s.drop, s.reach, HALF_BODY_M) : null;
    if (s) {
      this.fallT = 1;
      this.out = 1;
      if (!wasSwinging) this.swingClock = 0;
    }
  }

  /**
   * Places the ghost from the core's result.
   * @param restDeck the point under the anchor (deck plane, metres)
   * @param feetDepthM feet depth below the deck at the bottom of the fall, metres
   * @param anchorLocal the anchor point, SiteRoot-local cm
   * @param floorDepthM the lower floor depth in use, metres
   */
  setTarget(restDeck: Vec2, feetDepthM: number, anchorLocal: vec3, floorDepthM: number): void {
    this.rest = restDeck;
    this.anchorLocal = anchorLocal;
    this.floorDepth = floorDepthM;
    if (!this.visible || this.isSwinging()) {
      this.shownDepth = feetDepthM;
      this.fromDepth = feetDepthM;
      this.moveT = 1;
    } else if (Math.abs(feetDepthM - this.targetDepth) > 1e-4) {
      this.fromDepth = this.shownDepth;
      this.moveT = 0;
    }
    this.targetDepth = feetDepthM;
    this.layOut();
    this.draw();
  }

  /** The ring on the deck the rope really comes from, local cm; null for an anchor aloft. */
  setDeckRing(ring: vec3 | null): void {
    this.ringFrom = ring;
  }

  setVisible(on: boolean): void {
    this.visible = on;
    if (on && this.cameraObject) {
      // Decide the fades before the first frame, so it never flashes in front of the eyes.
      this.pose(0);
      this.near = this.nearestCm() < this.nearFadeM * 100;
    }
    this.updateWatch();
    if (on && (this.near || this.aside)) this.fade = 0;
    this.applyShown();
    this.draw();
  }

  /** A third-person capture: the camera is not the wearer, so nothing fades for being off to a side. */
  setSpectator(on: boolean): void {
    this.spectator = on;
  }

  isVisible(): boolean {
    return this.visible;
  }

  /** Says which points (SiteRoot-local) lie behind the interface: no rope is drawn there. */
  setBehind(behind: (p: vec3) => boolean): void {
    this.behind = behind;
  }

  /** Steps the ghost aside (measuring, sources open) without changing whether it is shown. */
  setHeld(held: boolean): void {
    if (held === this.held) {
      return;
    }
    this.held = held;
    this.updateWatch();
    this.applyShown();
  }

  /** True while the body is faded out because part of it is near the eyes. */
  isFadedNear(): boolean {
    return this.near;
  }

  /** Opacity of the body now (1 shown, 0 faded out). */
  getOpacity(): number {
    return this.visible ? this.fade : 0;
  }

  /** True when the ghost is on screen: shown and not stepped aside. */
  isDrawn(): boolean {
    return this.visible && !this.held && !this.staged.hidden;
  }

  // ---- film staging (TetherFilm only): how much of the same result shows, and when it falls ----

  /** Once staged, a view from outside reads the words and measure as the wearer would. */
  private directed = false;
  /** Armed for the film's fall: it does not fade for being off the gaze until staged again. */
  private onShow = false;

  stage(to: { hidden: boolean; blocks: number | null; words: boolean }): void {
    this.directed = true;
    this.onShow = false;
    this.staged = to;
    this.updateWatch();
    this.applyShown();
  }

  /** Waits at the roof edge, about to fall. */
  arm(): void {
    if (this.fall.length < 2) return;
    this.freezeAt = 0;
    this.unseen = false;
    this.onShow = true;
    this.rewind();
  }

  /** Lets an armed fall go, over this many seconds. */
  drop(seconds: number): void {
    if (this.fall.length < 2) return;
    this.freezeAt = -1;
    this.unseen = false;
    this.clipSeconds = seconds;
    this.rewind();
  }

  /** The fall already at its end. */
  land(): void {
    this.freezeAt = -1;
    this.unseen = false;
    this.rising = false;
    this.fallT = 1;
    this.shownDepth = this.targetDepth;
    this.out = 1;
  }

  /** The rise from an earlier feet depth to where the fall now stops. */
  lift(fromFeetM: number, seconds: number): void {
    this.freezeAt = -1;
    this.playRise(fromFeetM, this.targetDepth);
    this.clipSeconds = seconds;
    this.unseen = false;
  }

  /** The depth the measure is built to: the staged blocks, else as far as the fall has gone. */
  private builtDepth(): number {
    const blocks = this.staged.blocks;
    if (blocks === null) return this.fallT >= 1 ? Infinity : this.shownDepth;
    const segments = this.outcome && this.outcome.ladder ? this.outcome.ladder.segments : [];
    return segments.slice(0, blocks).reduce((a, s) => a + s.metres, 0) + 1e-4;
  }

  /** Drawn, and not faded away. */
  private isSeen(): boolean {
    return this.isDrawn() && this.fade > 0.01;
  }

  /**
   * True while the ghost is drawn and the wearer is looking down at the fall
   * (with hysteresis, TetherScreenLayout.WATCH). The console stands down then.
   */
  isWatched(): boolean {
    return this.isDrawn() && this.watched;
  }

  /** The corners (world) of the labels showing and of the figure, so screen cues keep off them. */
  getOutlines(): vec3[][] {
    if (!this.isSeen() || !this.body || !this.ladder || !this.floor || !this.swingMarks) {
      return [];
    }
    const toWorld = this.getTransform().getWorldTransform();
    const figure = this.body.points().map((p) => toWorld.multiplyPoint(p));
    return [figure].concat(
      this.ladder.getOutlines(),
      this.floor.getOutlines(),
      this.swingMarks.getOutlines(),
    );
  }

  /** The lines (world) of the result: the ladder, and the rope into the D-ring. */
  getLines(): vec3[][] {
    if (!this.isSeen() || !this.ladder) {
      return [];
    }
    const toWorld = this.getTransform().getWorldTransform();
    const out: vec3[][] = [];
    const ladder = this.ladder.getLine();
    if (ladder) out.push(ladder);
    if (this.ropeEnds) out.push(this.ropeEnds.map((p) => toWorld.multiplyPoint(p)));
    return out;
  }

  isSwinging(): boolean {
    return this.outcome !== null && this.outcome.swing !== null;
  }

  /** The words in large letters: at the floor, or at the swing's strike. */
  getWords(): string {
    if (!this.outcome) return "";
    return this.outcome.swing ? this.outcome.swing.words : this.outcome.words;
  }

  /** The figure under the large words, or "". */
  getDetail(): string {
    return this.outcome && !this.outcome.swing ? this.outcome.detail : "";
  }

  /** The ladder's labels, from the deck down. */
  getLadderLabels(): string[] {
    return this.ladder ? this.ladder.getLabels() : [];
  }

  private build(): void {
    const base = this.unlitMaterial;
    this.root = child(this.sceneObject, "Ghost");
    this.floor = new FloorTarget(this.root, base, GHOST_ORDER);
    // `width` is the whole rope's, `stub` that of the end left while watched.
    const rope = (
      name: string,
      tint: Tinted,
      width: number,
      stub: number,
      order: number,
    ): RenderMeshVisual => {
      const set = new SegmentSet(ROPE_SEGMENTS);
      const rmv = showMesh(child(this.root!, name), set.getMesh(), tint.material);
      rmv.setRenderOrder(order);
      this.rope.push({ set, tint, width, stub });
      return rmv;
    };
    // A white edge under the stub, so the rope is seen to land in the D-ring.
    const edge = seeThrough(base, 0.9, 1, COLOR.text);
    this.stubEdge = { tint: edge, rmv: rope("RopeStubEdge", edge, 0, 1.6, GHOST_ORDER + 2) };
    this.seeThroughRope = seeThrough(base, 1);
    this.ropeVisual = rope("RopeSeeThrough", this.seeThroughRope, 1.0, 1.0, GHOST_ORDER + 2);
    rope("RopeSolid", depthSolid(base), 1.1, 1.0, GHOST_ORDER + 3);
    const faint = seeThrough(base, RING_LINE_ALPHA);
    const set = new SegmentSet(1);
    const obj = child(this.root, "RopeFromRing");
    showMesh(obj, set.getMesh(), faint.material).setRenderOrder(GHOST_ORDER + 1);
    obj.enabled = false;
    this.ringLine = { set, tint: faint, obj };
    this.body = new GhostBody(this.root, "Worker", base, { stencil: 10, order: GHOST_ORDER + 4 });
    this.body.setPose(this.hang);
    this.ladder = new FallLadder(this.root, base, GHOST_ORDER + 30);
    this.swingMarks = new SwingMarks(this.root, base, GHOST_ORDER);
  }

  /** The parts that change only with the result: ladder, floor target, swing path. */
  private layOut(): void {
    const o = this.outcome;
    if (!o || !this.floor || !this.ladder || !this.swingMarks) {
      return;
    }
    this.landed = this.landingPose();
    this.setFocus();
    const under = deckToLocal(vec2(this.rest.x, this.rest.y - this.outNow()), -this.floorDepth);
    const color = o.swing ? COLOR.amber : this.toneColor();
    this.floor.set(under, color, o.hits && !o.swing, o.swing ? "" : o.words, o.detail);
    if (o.ladder && !o.swing) {
      const limit = o.ladder.limit;
      const labels: LadderLabel[] = [];
      let at = 0;
      for (const s of o.ladder.segments) {
        const end = at + s.metres;
        // A segment past a rated limit is labelled on its part beyond the limit; a long first
        // segment near its lower end, closer to the ghost and below the controls.
        const from = limit && limit.metres > at && limit.metres < end ? limit.metres : at;
        const below = at >= this.floorDepth - 1e-3;
        const past = from > at;
        const share = past ? 0.65 : at === 0 ? 0.88 : 0.5;
        labels.push({
          depth: from + (end - from) * share,
          from,
          to: end,
          text: s.text,
          kind: below ? "short" : past ? "over" : s.key,
        });
        at = end;
      }
      if (limit) {
        labels.push({
          depth: limit.metres,
          from: limit.metres,
          to: limit.metres,
          text: limit.text,
          kind: "short",
        });
        labels.sort((a, b) => a.depth - b.depth);
      }
      this.ladder.setData({
        bars: ladderBars({
          segments: o.ladder.segments,
          floorDepth: this.floorDepth,
          limit: limit ? limit.metres : null,
        }),
        labels,
        limit: limit ? limit.metres : null,
        floorDepth: this.floorDepth,
      });
    } else {
      this.ladder.setData(null);
    }
    const s = o.swing;
    // A swing does not land under the anchor: no floor target for it.
    this.floor.setShown(s === null);
    this.swingMarks.root.enabled = s !== null;
    if (s && this.plan) {
      const plan = this.plan;
      const stop = this.swingPoint(plan.end);
      // On the column's face, level with the worker's chest.
      const strike = plan.strikes
        ? new vec3((this.rest.x + s.side * (s.reach as number)) * 100, stop.y - 28, stop.z)
        : null;
      this.swingMarks.set(plan, (u) => this.swingPoint(u), strike, s.words);
      const c = s.column;
      // The mast stands from the level below up to the beam: one amber column, with no lid at
      // deck level.
      this.swingMarks.setColumn(
        c ? deckToLocal(c.position, 0) : null,
        c ? c.radius * 100 : 0,
        this.floorDepth * 100,
        DEMO_ANCHOR_HEIGHTS.BEAM * 100,
        strike ? strike.y : stop.y,
      );
    }
  }

  /**
   * The posture on the level below when the fall reaches it, or null. A free
   * fall lands crouched; a fall that runs out of room buckles into what is left
   * between the level and where the core puts the D-ring.
   */
  private landingPose(): GhostPose | null {
    const o = this.outcome;
    if (!o || !o.hits || o.swing) {
      return null;
    }
    const below = (this.targetDepth - this.floorDepth) * 100;
    const drop = below > 0.5 ? Math.min(STRIKE_DROP_CM, HANG_DROP_CM - below) : LANDING_DROP_CM;
    return ghostPose("strike", drop);
  }

  /** The D-ring where the ghost comes to rest, local cm (not swinging). */
  private restRing(): vec3 {
    const depth = this.landed
      ? this.floorDepth - this.landed.drop / 100
      : this.targetDepth - this.dRingHeightM();
    return deckToLocal(vec2(this.rest.x, this.rest.y - this.outFromEdgeM), -depth);
  }

  private outNow(): number {
    return this.isSwinging() ? this.swingOutM : this.outFromEdgeM;
  }

  /** The D-ring of the swinging ghost `u` metres from under the anchor, local cm. */
  private swingPoint(u: number): vec3 {
    const s = this.outcome!.swing!;
    const feet = this.targetDepth - swingRise(this.plan!, u);
    return deckToLocal(
      vec2(this.rest.x + s.side * u, this.rest.y - this.swingOutM),
      -feet + this.dRingHeightM(),
    );
  }

  private dRingHeightM(): number {
    return HANG_DROP_CM / 100;
  }

  /** The angle of the rope from the anchor to a D-ring at `at`, radians. */
  private tiltAt(at: vec3): number {
    return Math.atan2(at.x - this.anchorLocal.x, Math.max(1, this.anchorLocal.y - at.y));
  }

  /** Moves the body to where it is now. */
  private pose(dt: number): void {
    if (!this.body || !this.outcome) {
      return;
    }
    if (this.isSwinging() && this.plan) {
      this.swingClock += dt;
      let phase = (this.swingClock / Math.max(0.5, this.swingSeconds)) % 1;
      if (this.freezeAt >= 0) phase = this.freezeAt;
      const at = swingAt(this.plan, phase);
      this.impact = at.impact;
      this.dRingAt = this.swingPoint(at.u);
      this.shownDepth = this.targetDepth - swingRise(this.plan, at.u);
      this.body.setPose(this.hang);
      this.body.hangAt(this.dRingAt, this.tiltAt(this.dRingAt));
    } else {
      this.impact = -1;
      // Once the soles reach the level below, the worker lands on it and goes no lower.
      const down = this.landed !== null && this.shownDepth >= this.floorDepth - 0.02;
      const posture = down ? (this.landed as GhostPose) : this.hang;
      const depth = down
        ? this.floorDepth - posture.drop / 100
        : this.shownDepth - this.dRingHeightM();
      this.dRingAt = deckToLocal(
        vec2(this.rest.x, this.rest.y - this.outFromEdgeM * this.out),
        -depth,
      );
      this.body.setPose(posture);
      this.body.hangAt(this.dRingAt, 0);
    }
    const tone = this.toneColor();
    if (tone !== this.toneDrawn) {
      this.toneDrawn = tone;
      this.body.setColor(tone);
      this.rope.forEach((r) => {
        if (r.tint !== this.stubEdge?.tint) r.tint.setColor(tone);
      });
    }
  }

  private toneColor(): vec4 {
    const o = this.outcome;
    if (!o || !o.failing) return COLOR.mint;
    if (o.swing) return this.impact >= 0 ? COLOR.alert : COLOR.amber;
    return o.hits ? COLOR.alert : COLOR.amber;
  }

  private tick(): void {
    if (!this.visible) {
      return;
    }
    const dt = getDeltaTime();
    if (this.fallT < 1) {
      this.advanceFall(dt);
    } else if (this.moveT < 1) {
      this.moveT = Math.min(1, this.moveT + dt / Math.max(0.05, this.moveSeconds));
      this.shownDepth =
        this.fromDepth + (this.targetDepth - this.fromDepth) * easeInOut(this.moveT);
    }
    this.pose(dt);
    this.updateWatch();
    this.showOnFirstLook();
    // Any part within nearFadeM of the eyes, or the whole of it well off the gaze, fades it out.
    if (this.cameraObject) {
      this.near = this.nearestCm() < this.nearFadeM * 100;
      const target = this.near || this.aside ? 0 : 1;
      if (Math.abs(target - this.fade) > 1e-3) {
        const step = dt / Math.max(0.01, this.fadeSeconds);
        this.fade =
          target > this.fade ? Math.min(1, this.fade + step) : Math.max(0, this.fade - step);
        this.applyShown();
      }
    }
  }

  private advanceFall(dt: number): void {
    this.fallT = Math.min(1, this.fallT + dt / Math.max(0.3, this.clipSeconds));
    if (this.freezeAt >= 0 && this.freezeAt < 1) {
      this.fallT = Math.min(this.fallT, this.freezeAt);
    }
    const keys = this.fall;
    let i = 0;
    while (i < keys.length - 2 && this.fallT > keys[i + 1].at) i++;
    const a = keys[i];
    const b = keys[Math.min(keys.length - 1, i + 1)];
    const u = b.at > a.at ? Math.max(0, Math.min(1, (this.fallT - a.at) / (b.at - a.at))) : 1;
    const e = a.key === "stepOff" ? u * u : easeInOut(u);
    this.shownDepth = a.feetDepth + (b.feetDepth - a.feetDepth) * e;
    this.out = a.out + (b.out - a.out) * e;
    if (this.fallT >= 1) {
      this.shownDepth = this.targetDepth;
      this.out = 1;
    }
  }

  /** Nearest distance (cm) from the eyes to the body, judged at its joints. */
  private nearestCm(): number {
    if (!this.cameraObject || !this.body) {
      return Infinity;
    }
    const eye = this.eyeLocal();
    // SiteRoot is unscaled, so local cm are world cm.
    return this.body.points().reduce((a, p) => Math.min(a, eye.distance(p) - JOINT_CM), Infinity);
  }

  private eyeLocal(): vec3 {
    return this.getTransform()
      .getInvertedWorldTransform()
      .multiplyPoint(this.cameraObject.getTransform().getWorldPosition());
  }

  /** The wearer's head in this object's frame (a stand-in view from the roof with no camera). */
  private head(): Head {
    if (!this.cameraObject) {
      return { eye: new vec3(0, 160, 200), back: new vec3(0, 0.8, 0.6), right: vec3.right() };
    }
    const inv = this.getTransform().getInvertedWorldTransform();
    const t = this.cameraObject.getTransform();
    return {
      eye: this.eyeLocal(),
      back: inv.multiplyDirection(t.forward).normalize(),
      right: inv.multiplyDirection(t.right).normalize(),
    };
  }

  /** Whether the wearer is looking down at the fall: near enough to any point of the result. */
  private updateWatch(): void {
    if (!this.isDrawn() || !this.outcome || this.focus.length === 0) {
      this.watched = false;
      return;
    }
    if (!this.cameraObject) {
      this.watched = true;
      return;
    }
    const head = this.head();
    const look = head.back.uniformScale(-1);
    const angle = Math.min(...this.focus.map((p) => angleBetweenDeg(look, p.sub(head.eye))));
    this.watched = watchStep(this.watched, angle, pitchDownDeg(look));
    const middle = vec3.lerp(this.focus[0], this.focus[1], 0.5);
    const side = (Math.atan(Math.abs(seenFrom(head, middle).u)) * 180) / Math.PI;
    const k = this.aside ? 1 : 0;
    this.aside =
      !this.spectator &&
      !this.onShow &&
      !this.watched &&
      (angle > ASIDE_OFF_DEG[k] || side > ASIDE_SIDE_DEG[k]);
  }

  /** The points of the result a wearer looks at: the worker at rest, below it, and the strike. */
  private setFocus(): void {
    const below = new vec3(0, -60, 0);
    if (this.isSwinging() && this.plan) {
      const end = this.swingPoint(this.plan.end);
      const under = this.swingPoint(0);
      this.focus = [end, end.add(below), under, under.add(below)];
      return;
    }
    const ring = this.restRing();
    const floor = deckToLocal(vec2(this.rest.x, this.rest.y - this.outFromEdgeM), -this.floorDepth);
    this.focus = [ring, ring.add(below), floor];
  }

  /** Shows or hides the whole ghost and fades the body, rope and floor ring by the near fade. */
  private applyShown(): void {
    const gone = this.aside && this.fade <= 0.01;
    if (this.root) this.root.enabled = this.isDrawn() && !gone;
    if (!this.body || !this.floor) {
      return;
    }
    const solid = this.fade > 0.01;
    this.body.root.enabled = solid;
    this.body.setFade(this.fade);
    this.rope.forEach((r) => r.tint.setFade(this.fade));
    this.floor.setFade(this.fade);
  }

  /** Everything that depends on where the eyes are: the rope, the labels, the marks. */
  private draw(): void {
    const o = this.outcome;
    if (!this.isDrawn() || !o || !this.floor || !this.ladder || !this.swingMarks) {
      return;
    }
    const head = this.head();
    this.drawRope(this.cameraObject ? head.eye : null);
    const landed = this.fallT >= 1 || (o.hits && this.shownDepth >= this.floorDepth - 1e-3);
    const dt = getDeltaTime();
    // Words and measures show while the ghost is watched; otherwise they would only clutter.
    const read = this.watched || (this.spectator && this.directed);
    const figure = this.figureBoxes(head);
    if (o.swing && this.plan) {
      // The words sit under the end of the swing, clear of everywhere the worker
      // swings through and of the roof's yellow edge.
      const low = this.swingPoint(this.plan.end).add(new vec3(0, -HANG_DROP_CM - 30, 0));
      const taken = figure.concat(this.sweepBoxes(head, this.plan), this.stripeBoxes(head));
      this.swingMarks.update(head, this.impact, low, read, taken);
      return;
    }
    const words = this.floor.update(
      head,
      landed,
      dt,
      read && this.staged.words,
      figure.concat(this.stripeBoxes(head)),
    );
    this.ladder.setShown(read && this.staged.blocks !== 0);
    const ring = this.restRing();
    const ghost = seenFrom(head, ring);
    if (ghost.u > LADDER_FLIP) this.ladderSide = -1;
    else if (ghost.u < -LADDER_FLIP / 2) this.ladderSide = 1;
    const under = deckToLocal(vec2(this.rest.x, this.rest.y - this.outFromEdgeM), 0);
    const foot = under.add(this.ladderAside(head, ring));
    // Labels stay above result words that stand below the ghost.
    const window =
      words && words.top < ghost.v
        ? { ...WINDOW, bottom: Math.max(WINDOW.bottom, words.top) }
        : WINDOW;
    // Labels stay on the ladder's side of the worker: a leader never crosses the body.
    const far: Box =
      this.ladderSide > 0
        ? { ...WINDOW, left: -1, right: ghost.u }
        : { ...WINDOW, left: ghost.u, right: 1 };
    this.ladder.update(foot, head, this.builtDepth(), {
      window,
      keepOff: figure.concat(words ? [words, far] : [far]),
      side: this.ladderSide,
    });
  }

  /**
   * Where the ladder stands from under the ghost: to one side on screen. Seen
   * from nearly straight above (near the edge) a ladder level with the worker
   * lies almost flat across the window, so it also moves away from the wearer,
   * where it stands more upright.
   */
  private ladderAside(head: Head, ring: vec3): vec3 {
    const down = pitchDownDeg(ring.sub(head.eye));
    const steep = Math.max(0, Math.min(1, (down - STEEP_FROM_DEG) / STEEP_SPAN_DEG));
    const view = viewFrom(head, ring);
    const flat = new vec3(view.up.x, 0, view.up.z);
    const away = flat.length > 1e-3 ? flat.normalize() : vec3.back();
    return view.right
      .uniformScale(this.ladderSide * this.ladderSideM * 100)
      .add(away.uniformScale(STEEP_FARTHER_CM * steep));
  }

  /** The room each piece of the worker takes on the window. */
  private figureBoxes(head: Head): Box[] {
    if (!this.body || this.fade <= 0.01) {
      return [];
    }
    return this.body.pieces().map((piece) => {
      const seen = piece.points.map((p) => seenFrom(head, p));
      return boxAround(seen, piece.reach / seen[0].z);
    });
  }

  /** The rope into the D-ring: all of it from the anchor, or while watched just its end. */
  private drawRope(eye: vec3 | null): void {
    const along = this.anchorLocal.sub(this.dRingAt);
    const length = along.length;
    const stub = this.watched && length > STUB_CM;
    const from = stub ? this.dRingAt.add(along.uniformScale(STUB_CM / length)) : this.anchorLocal;
    const parts = stub
      ? splitAroundPoint(from, this.dRingAt, eye, this.eyeClearanceCm)
      : this.clearRope(from, this.dRingAt, eye);
    if (this.ropeVisual && this.stubEdge && this.body) {
      // The stub is drawn over the back, into the ring.
      this.stubEdge.rmv.setRenderOrder(this.body.ringOrder - 1);
      this.ropeVisual.setRenderOrder(this.watched ? this.body.ringOrder : GHOST_ORDER + 2);
    }
    const none = vec3.zero();
    const thin = (p: [vec3, vec3], width: number): number =>
      eye ? Math.min(width, angleCm(eye, vec3.lerp(p[0], p[1], 0.5), ROPE_MAX_DEG)) : width;
    for (const r of this.rope) {
      for (let k = 0; k < ROPE_SEGMENTS; k++) {
        const p = k < parts.length ? parts[k] : null;
        const width = p ? thin(p, stub ? r.stub : r.width) : 0;
        r.set.set(k, p ? p[0] : none, p ? p[1] : none, width);
      }
      r.set.commit();
    }
    this.ropeEnds = [from, this.dRingAt];
    this.seeThroughRope?.setFade(this.fade * (this.watched ? 1 : UNWATCHED_ROPE));
    this.drawRingLine(stub && !this.isSwinging() ? from : null, eye);
  }

  /** The faint line from a ring on the deck down to where the rope's stub begins. */
  private drawRingLine(to: vec3 | null, eye: vec3 | null): void {
    const line = this.ringLine;
    if (!line) {
      return;
    }
    const ring = this.ringFrom;
    line.obj.enabled = ring !== null && to !== null && this.fade > 0.01;
    if (!ring || !to) {
      return;
    }
    const width = (a: vec3): number => (eye ? angleCm(eye, a, RING_LINE_DEG) : 0.4);
    line.set.set(0, ring, to, width(ring), width(to));
    line.set.commit();
    line.tint.setColor(this.toneColor());
    line.tint.setFade(this.fade);
  }

  /** The room the roof's yellow edge stripe takes on the window, in short lengths. */
  private stripeBoxes(head: Head): Box[] {
    const out: Box[] = [];
    const step = 40;
    for (let x = head.eye.x - 240; x < head.eye.x + 240; x += step) {
      const seen = [
        new vec3(x, STRIPE_Y, STRIPE_Z[0]),
        new vec3(x + step, STRIPE_Y, STRIPE_Z[0]),
        new vec3(x, STRIPE_Y, STRIPE_Z[1]),
        new vec3(x + step, STRIPE_Y, STRIPE_Z[1]),
      ].map((p) => seenFrom(head, p));
      if (seen.every((q) => q.z > 20)) out.push(boxAround(seen, 0));
    }
    return out;
  }

  /** The room the worker passes through over the whole swing, in short lengths. */
  private sweepBoxes(head: Head, plan: SwingPlan): Box[] {
    const out: Box[] = [];
    const end = plan.strikes ? plan.end : plan.r;
    for (let k = 0; k <= 6; k++) {
      const ring = this.swingPoint(-plan.r + ((end + plan.r) * k) / 6);
      const seen = [ring.add(new vec3(0, 55, 0)), ring.add(new vec3(0, -HANG_DROP_CM, 0))].map(
        (p) => seenFrom(head, p),
      );
      if (seen.every((q) => q.z > 20)) out.push(boxAround(seen, 38 / seen[0].z));
    }
    return out;
  }

  /** The whole rope in short lengths, leaving out any near the eyes or behind the interface. */
  private clearRope(a: vec3, b: vec3, eye: vec3 | null): [vec3, vec3][] {
    const n = Math.max(1, Math.min(ROPE_SEGMENTS - 2, Math.ceil(a.distance(b) / ROPE_PIECE_CM)));
    const out: [vec3, vec3][] = [];
    for (let i = 0; i < n; i++) {
      const parts = splitAroundPoint(
        vec3.lerp(a, b, i / n),
        vec3.lerp(a, b, (i + 1) / n),
        eye,
        this.eyeClearanceCm,
      );
      for (const p of parts) {
        if (!this.behind || !this.behind(vec3.lerp(p[0], p[1], 0.5))) out.push(p);
      }
    }
    return out;
  }
}
