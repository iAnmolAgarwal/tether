/**
 * TetherSectionModel: the small model beside the card, the main view of the
 * result (docs/visual-direction.md section 6, plus the story additions).
 *
 * Side elevation (clearance results): deck slab with "Deck", the deck face,
 * the floor with ground ticks, the safety-margin band above the floor, the
 * "Drop" bracket, the anchor and rope, the miniature figure, and the
 * clearance STACK: labelled segments from the deck down (Rope 1.83 m,
 * Absorber 1.07 m, Stretch 0.30 m, Margin 0.61 m) that add up to
 * "Need 3.81 m", with the difference as one solid block (amber "0.81 m short"
 * or mint "0.41 m spare"; neutral while the figure is still rising to a new
 * result, or while the edge caution has taken the place of "Clear"). The margin band, named "Margin" on its dashed top line, makes
 * "short" with the feet still above the floor read correctly: the fall ends
 * inside the margin. That line breaks around the Drop stem and the figure, and
 * the floor's hatching stops short of where the figure meets the floor.
 * Free fall too long: the figure on the deck clipped to an anchor at its
 * feet, the slack rope, the drop to the floor, and two brackets from the
 * D-ring: the fall before the rope tightens (amber) against the rating (ice).
 * Front elevation (swing hazard): the figure swings along a dashed amber arc
 * into the column, the strike point marked, "Column 1.00 m from the anchor".
 * The fall and the swing play once in slow motion (a small "Slow-motion
 * replay" pill in the plate's top-left band); Replay, an icon button on the
 * plate's top-right corner drawn by the rail's control layer, plays them again.
 * The plate is sized from the drawing AND every label (with a margin), so no
 * label or mark ever spills outside it.
 * Inputs: lit body material, flat material. Lives in the interface plane.
 * Fits inside `maxWidthCm` x `maxHeightCm` with its bottom-left corner at this
 * object's origin.
 * Must not: compute clearance; every depth, segment and number comes from Core.
 *
 * Model frame (inside Content): origin at the deck edge at deck level, +X out
 * over the drop (front elevation: +X along the edge towards the column), +Y up.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import {
  FallKeyframe,
  formatFromAnchor,
  formatMetresDown,
  formatMetresUp,
  formatSpare,
} from "../Core/index";
import { LineMesh, SegmentSet, showMesh } from "./TetherGeom";
import { FIGURE_DRING_HEIGHT_CM, FigureParts, buildFigure } from "./TetherFigure";
import {
  CAP,
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  asInterface,
  child,
  easeInOut,
  flatMaterial,
  makeText,
  setTextColor,
  withAlpha,
} from "./TetherTheme";

/** Model label cap height (local units) and the stack labels' slightly smaller one. */
const LABEL_CAP = CAP.modelLabel;
const STACK_CAP = CAP.modelLabel * 0.95;
/** Closest two stack labels may sit, local units (below this a label would leave its segment). */
const STACK_LABEL_GAP = 1.45;
/** Stack labels start this far right of the stack's centre line, local units (clear of its end ticks). */
const STACK_LABEL_OUT = 1.3;
/** The left "Margin" label: its right end this far (m) left of the Drop stem, and its lift above the dashed line (caps). */
const MARGIN_LABEL_INSET_M = 0.45;
const MARGIN_LABEL_LIFT = 1.3;
/** Half the width of the clearance stack's bar, metres. */
const STACK_HALF_M = 0.14;
/** Colour of the difference while the figure is still rising: no verdict yet. */
const NO_VERDICT = withAlpha(COLOR.text, 0.6);
/** Where the "Drop" stem stands in the side view, metres from the deck face (on the deck side). */
const SIDE_DROP_X = -0.6;
/** The same in the free-fall view (out over the drop, clear of the figure on the deck). */
const FREE_DROP_X = 0.45;
/** Margin kept between every label or mark and the plate's edge, local units. */
const PLATE_MARGIN = 1.0;
/** Height of the band at the top of the plate that holds the "Slow-motion replay" pill. */
const TAG_BAND = 2.8;
/** The Replay icon's drawn size, local units: small and muted (its pinch target is larger, 6 cm at reach). */
export const REPLAY_ICON = 2.8;

/** Half the miniature figure's width, metres (its body never overlaps the column in the swing view). */
const FIGURE_HALF_WIDTH_M = 0.2;
/** Clear gap between the figure and the column in the swing's first frame, metres (drawing only). */
const SWING_START_CLEAR_M = 0.12;

/** A plate rectangle, local units. */
export interface PlateRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Width of a label in local units (longest line). */
function labelWidth(text: string, cap: number): number {
  const longest = text.split("\n").reduce((m, l) => Math.max(m, l.length), 0);
  return longest * cap * CHAR_WIDTH_PER_CAP;
}

/** One stack segment as the model draws it (label already formatted by Core). */
export interface ModelSegment {
  text: string;
  metres: number;
}

/** Everything the side elevation shows (all from Core). */
export interface SideResult {
  deck: number;
  anchorH: number;
  dRingH: number;
  feetDepth: number;
  required: number;
  spare: number;
  margin: number;
  segments: ModelSegment[];
  timeline: FallKeyframe[];
}

/** Everything the free-fall view shows (all from Core). */
export interface FreeFallView {
  deck: number;
  anchorH: number;
  dRingH: number;
  freeFall: number;
  limit: number;
}

/** Everything the front elevation shows (all from Core). */
export interface SwingResult {
  deck: number;
  anchorH: number;
  dRingH: number;
  r: number;
  nearFace: number;
  obstacleWidth: number;
  label: string;
}

@component
export class TetherSectionModel extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherSectionModel – side / front elevation (main result view)</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Lit material for the miniature figure's body")
  bodyMaterial: Material;

  @input
  @hint("Flat material for the model lines and fills")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(1.5, 10, 0.1))
  @hint("Largest model scale, cm per real metre (shrinks to fit)")
  cmPerMetre: number = 8;

  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Tallest the model may be, cm (keeps it inside the narrow view)")
  maxHeightCm: number = 27;

  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Widest the model may be, cm")
  maxWidthCm: number = 24;

  @input
  @widget(new SliderWidget(1, 5, 0.1))
  @hint("Length of the slow-motion fall, seconds (presentation only)")
  fallSeconds: number = 2.7;

  @input
  @widget(new SliderWidget(0.3, 3, 0.1))
  @hint("Length of the rise when a fix is made, seconds")
  riseSeconds: number = 1.0;

  @input
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("Figure hangs this far out from the deck face, metres")
  outFromEdgeM: number = 0.35;

  @input
  @widget(new SliderWidget(0.5, 2, 0.1))
  @hint("Clearance stack distance out from the deck face, metres")
  stackOutM: number = 1.25;

  @ui.group_end
  private content: SceneObject | null = null;
  private side: SceneObject | null = null;
  private front: SceneObject | null = null;
  private free: SceneObject | null = null;
  private sideFigure: FigureParts | null = null;
  private frontFigure: FigureParts | null = null;
  private freeFigure: FigureParts | null = null;
  private slowTag: SceneObject | null = null;
  private slowPlate: RoundedRectangle | null = null;
  private plate: RoundedRectangle | null = null;
  private visible = false;
  private mode: "side" | "front" | "free" = "side";
  private res: SideResult | null = null;
  private swing: SwingResult | null = null;
  private ff: FreeFallView | null = null;
  private s = 2.6;
  private shownDepth = 0;
  private shownOut = 1;
  private shownNeed = 0;
  // Animation: "fall" plays the timeline, "rise" interpolates, "swing" plays the pendulum.
  private anim: "none" | "fall" | "rise" | "swing" = "none";
  private animT = 0;
  private fromDepth = 0;
  private fromNeed = 0;
  private dyn: SegmentSet | null = null;
  private frontDyn: SegmentSet | null = null;
  private mats: { [k: string]: Material } = {};
  private labels: { [k: string]: Text } = {};
  private stackTexts: Text[] = [];

  onAwake(): void {
    this.content = child(this.sceneObject, "Content");
    this.side = child(this.content, "Side");
    this.front = child(this.content, "Front");
    this.free = child(this.content, "FreeFall");
    if (this.bodyMaterial && this.unlitMaterial) {
      this.sideFigure = buildFigure(
        this.side,
        "MiniFigure",
        this.bodyMaterial,
        this.unlitMaterial,
        "mini",
      );
      this.sideFigure.root.getTransform().setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.up()));
      this.overlay(this.sideFigure.root, ORDER.hudLine + 6);
      this.frontFigure = buildFigure(
        this.front,
        "MiniFigureFront",
        this.bodyMaterial,
        this.unlitMaterial,
        "mini",
      );
      this.overlay(this.frontFigure.root, ORDER.hudLine + 6);
      this.freeFigure = buildFigure(
        this.free,
        "MiniFigureFree",
        this.bodyMaterial,
        this.unlitMaterial,
        "mini",
      );
      this.freeFigure.root.getTransform().setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.up()));
      this.overlay(this.freeFigure.root, ORDER.hudLine + 6);
    }
    this.createEvent("OnStartEvent").bind(() => this.buildTag());
    this.createEvent("UpdateEvent").bind(() => this.tick());
    this.setVisible(false);
  }

  // ---- public surface ----

  /**
   * Side elevation from the core's numbers. `how`: "fall" plays the fall from
   * the deck, "rise" moves the figure from where it is now (a fix), "none" jumps.
   */
  showSide(r: SideResult, how: "fall" | "rise" | "none"): void {
    const wasSide = this.mode === "side" && this.res !== null;
    this.mode = "side";
    this.res = r;
    this.played = false;
    this.fromDepth = wasSide ? this.shownDepth : r.feetDepth;
    this.fromNeed = wasSide ? this.shownNeed : r.required;
    const fromNeed = how === "rise" && wasSide ? this.fromNeed : r.required;
    this.s = this.fitScale((s) => this.sideRect(r, s, fromNeed));
    if (!(how === "rise" && wasSide)) {
      this.fromNeed = r.required;
    }
    this.anim =
      how === "fall" && r.timeline.length > 0
        ? "fall"
        : how === "rise" && wasSide
          ? "rise"
          : "none";
    this.animT = 0;
    if (this.anim === "none") {
      this.shownDepth = r.feetDepth;
      this.shownNeed = r.required;
      this.shownOut = 1;
    }
    this.drawSide();
    this.updateDynamic();
    this.applyMode();
  }

  /** Free fall too long: the slack rope and the fall against the rating. */
  showFreeFall(v: FreeFallView): void {
    this.mode = "free";
    this.ff = v;
    this.played = false;
    this.anim = "none";
    this.s = this.fitScale((s) => this.freeRect(v, s));
    this.drawFreeFall();
    this.applyMode();
  }

  /** Front elevation for a swing hazard; plays the pendulum once. */
  showSwing(w: SwingResult): void {
    this.mode = "front";
    this.swing = w;
    this.played = false;
    this.s = this.fitScale((s) => this.frontRect(w, s));
    this.anim = "swing";
    this.animT = 0;
    this.drawFront();
    this.updateFront(0);
    this.applyMode();
  }

  /** Forgets the last result (Start over). */
  reset(): void {
    this.res = null;
    this.swing = null;
    this.ff = null;
    this.anim = "none";
    this.mode = "side";
    this.setVisible(false);
  }

  private played = false;
  private spareWithheld = false;
  private freezeKind: "fall" | "rise" | "swing" | null = null;
  private freezeAt = 1;

  /** True once the fall or swing for the current result has played to its end (Replay may show). */
  hasPlayed(): boolean {
    return this.played;
  }

  /** DEBUG staging: hold the named animation at a fraction of its length (frame captures only). */
  debugFreeze(kind: "fall" | "rise" | "swing", at: number): void {
    this.freezeKind = kind;
    this.freezeAt = Math.max(0, Math.min(1, at));
  }

  /** Plays the current animation again (the Replay icon). */
  replay(): void {
    if (this.mode === "side" && this.res) {
      this.anim = this.res.timeline.length > 0 ? "fall" : "none";
      this.animT = 0;
    } else if (this.mode === "front" && this.swing) {
      this.anim = "swing";
      this.animT = 0;
    }
  }

  setVisible(on: boolean): void {
    this.visible = on;
    if (this.content) {
      this.content.enabled = on;
    }
    this.applyMode();
  }

  isVisible(): boolean {
    return this.visible;
  }

  isFront(): boolean {
    return this.mode === "front";
  }

  isFreeFall(): boolean {
    return this.mode === "free";
  }

  isPlaying(): boolean {
    return this.anim !== "none";
  }

  /**
   * Withholds the mint of a spare result (its number stays, in the no-verdict
   * colour) while the edge caution has taken the place of "Clear".
   */
  setSpareWithheld(on: boolean): void {
    if (on !== this.spareWithheld) {
      this.spareWithheld = on;
      this.updateDynamic();
    }
  }

  /** True while the figure is rising to a new result after a fix (no verdict to show yet). */
  isRising(): boolean {
    return this.anim === "rise";
  }

  getFeetBelowFloorM(): number {
    return this.res ? this.shownDepth - this.res.deck : 0;
  }

  getShownFeetDepthM(): number {
    return this.shownDepth;
  }

  getDifferenceLabel(): string {
    return this.labels.diff ? this.labels.diff.text : "";
  }

  getNeedLabel(): string {
    return this.labels.need ? this.labels.need.text : "";
  }

  /**
   * A model label by key (tests): "margin", "column", "ffFall", "ffRating", ...
   * Line breaks and no-break spaces read as single spaces (layout, not words).
   */
  getLabel(key: string): string {
    const t = this.labels[key];
    return t && t.getSceneObject().isEnabledInHierarchy ? t.text.replace(/[\s\u00a0]+/g, " ") : "";
  }

  /** The stack labels as shown, top to bottom. */
  getStackLabels(): string[] {
    return this.stackTexts.filter((t) => t.getSceneObject().enabled).map((t) => t.text);
  }

  // ---- drawing helpers ----

  /**
   * The largest scale (cm per metre, at most `cmPerMetre`) at which `rect(s)`,
   * the plate with every label and mark inside it, fits maxWidth x maxHeight.
   */
  private fitScale(rect: (s: number) => PlateRect): number {
    let s = this.cmPerMetre;
    for (let i = 0; i < 80 && s > 0.6; i++) {
      const r = rect(s);
      if (r.right - r.left <= this.maxWidthCm && r.top - r.bottom <= this.maxHeightCm) {
        return s;
      }
      s *= 0.97;
    }
    return s;
  }

  private m(x: number, y: number): vec3 {
    return new vec3(x * this.s, y * this.s, 0);
  }

  private overlay(root: SceneObject, order: number): void {
    const rmv = root.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!isNull(rmv) && rmv.mainMaterial) {
      rmv.mainMaterial.mainPass.depthTest = false;
      rmv.mainMaterial.mainPass.depthWrite = false;
      rmv.setRenderOrder(order);
    }
    for (let i = 0; i < root.getChildrenCount(); i++) {
      this.overlay(root.getChild(i), order);
    }
  }

  private mat(key: string, color: vec4): Material {
    if (!this.mats[key]) {
      this.mats[key] = flatMaterial(this.unlitMaterial, color, true);
    }
    this.mats[key].mainPass.baseColor = color;
    return this.mats[key];
  }

  private mesh(
    parent: SceneObject,
    name: string,
    m: LineMesh,
    key: string,
    color: vec4,
    order: number,
  ): void {
    showMesh(child(parent, name), m.build(), this.mat(key, color)).setRenderOrder(order);
  }

  private label(
    parent: SceneObject,
    key: string,
    text: string,
    pos: vec3,
    align: "left" | "center" | "right",
    color: vec4 = COLOR.text,
  ): Text {
    if (!this.labels[key]) {
      this.labels[key] = makeText(child(parent, "Label_" + key), text, {
        capCm: LABEL_CAP,
        align,
        color,
      });
    }
    const t = this.labels[key];
    t.text = text;
    setTextColor(t, color);
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(pos.add(new vec3(0, 0, 0.2)));
    t.getSceneObject().enabled = true;
    return t;
  }

  /** The dark plate, and moves the drawing so the plate's bottom-left is this object's origin. */
  private setPlate(r: PlateRect): void {
    if (!this.content) {
      return;
    }
    const obj = child(this.content, "ModelPlate");
    if (!this.plate) {
      this.plate = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      this.plate.cornerRadius = 1.4;
      this.plate.blendMode = 1;
      this.plate.backgroundColor = withAlpha(COLOR.plate, 0.97);
      this.plate.initialize();
      asInterface(this.plate, ORDER.hudPlate);
    }
    this.plate.size = new vec2(r.right - r.left, r.top - r.bottom);
    obj
      .getTransform()
      .setLocalPosition(new vec3((r.left + r.right) / 2, (r.top + r.bottom) / 2, -0.4));
    this.content.getTransform().setLocalPosition(new vec3(-r.left, -r.bottom, 0));
    this.plateRect = r;
    this.placeTag();
  }

  private plateRect: PlateRect = { left: 0, right: 0, top: 0, bottom: 0 };

  /**
   * The plate in this object's parent plane (local units): TetherMain puts the
   * Replay icon on its top-right corner.
   */
  getPlateInParent(): PlateRect {
    const r = this.plateRect;
    const o = this.getTransform().getLocalPosition();
    return {
      left: o.x,
      right: o.x + (r.right - r.left),
      top: o.y + (r.top - r.bottom),
      bottom: o.y,
    };
  }

  /** Centre of the Replay icon in the parent plane: the plate's top-right corner, inset. */
  getReplaySpot(): { x: number; y: number } {
    const r = this.getPlateInParent();
    return { x: r.right - 0.6 - REPLAY_ICON / 2, y: r.top - 0.6 - REPLAY_ICON / 2 };
  }

  /** True when the current view has a replayable animation (side fall or swing). */
  hasReplay(): boolean {
    return (
      (this.mode === "side" && this.res !== null && this.res.timeline.length > 0) ||
      (this.mode === "front" && this.swing !== null)
    );
  }

  /** The "Slow-motion replay" pill: in the top-left band of the plate, clear of the drawing and totals. */
  private placeTag(): void {
    if (!this.slowTag || !this.slowPlate) {
      return;
    }
    const w = labelWidth("Slow-motion replay", CAP.chipCaption) + 1.6;
    this.slowPlate.size = new vec2(w, 2.0);
    this.slowPlate
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(w / 2, 0, -0.1));
    this.slowTag
      .getTransform()
      .setLocalPosition(new vec3(this.plateRect.left + 0.6, this.plateRect.top - 0.6 - 1.0, 0.25));
  }

  private buildTag(): void {
    if (this.slowTag || !this.content) {
      return;
    }
    this.slowTag = child(this.content, "SlowMotionTag");
    const plateObj = child(this.slowTag, "TagPlate");
    this.slowPlate = plateObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    this.slowPlate.cornerRadius = 1.0;
    this.slowPlate.blendMode = 1;
    this.slowPlate.backgroundColor = withAlpha(COLOR.ice, 0.14);
    this.slowPlate.border = true;
    this.slowPlate.borderSize = 0.12;
    this.slowPlate.borderColor = withAlpha(COLOR.ice, 0.5);
    this.slowPlate.initialize();
    asInterface(this.slowPlate, ORDER.hudPlate + 2);
    const t = makeText(child(this.slowTag, "TagText"), "Slow-motion replay", {
      capCm: CAP.chipCaption,
      color: withAlpha(COLOR.text, 0.85),
      align: "left",
    });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0.8, 0, 0.1));
    this.placeTag();
    this.applyMode();
  }

  /** True while the "Slow-motion replay" pill is on show. */
  isTagShowing(): boolean {
    return this.slowTag !== null && this.slowTag.isEnabledInHierarchy;
  }

  private applyMode(): void {
    if (this.side) this.side.enabled = this.visible && this.mode === "side";
    if (this.front) this.front.enabled = this.visible && this.mode === "front";
    if (this.free) this.free.enabled = this.visible && this.mode === "free";
    if (this.slowTag)
      this.slowTag.enabled = this.visible && (this.anim === "fall" || this.anim === "swing");
  }

  /**
   * Deck slab, deck face and floor line with ground ticks from the left as far
   * as `hatchR`; the floor stops short of the stack labels. "Deck" sits above
   * the slab, right-aligned to end at `deckLabelRight` metres (clear of the
   * post or the figure).
   */
  private drawGround(
    P: SceneObject,
    D: number,
    deckL: number,
    floorR: number,
    hatchR: number,
    key: string,
    deckLabelRight: number,
  ): void {
    const slab = new LineMesh();
    slab.addQuad(this.m(deckL, 0), this.m(0, 0), this.m(0, -0.3), this.m(deckL, -0.3));
    this.mesh(P, key + "Slab", slab, "slab", withAlpha(COLOR.steel, 0.35), ORDER.hudLine);
    const topLine = new LineMesh();
    topLine.addSegment(this.m(deckL, 0), this.m(0, 0), 0.4);
    this.mesh(P, key + "SlabTop", topLine, "white", COLOR.text, ORDER.hudLine + 1);
    const steel = new LineMesh();
    steel.addSegment(this.m(0, -0.3), this.m(0, -D), 0.2);
    steel.addSegment(this.m(deckL, -D), this.m(floorR, -D), 0.5);
    for (let x = deckL + 0.4; x <= hatchR + 1e-6; x += 0.45) {
      steel.addSegment(this.m(x, -D), this.m(x - 0.3, -D - 0.3), 0.2);
    }
    this.mesh(P, key + "Steel", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    this.label(
      P,
      key + "deck",
      "Roof",
      new vec3(deckLabelRight * this.s, 0.3 * this.s + LABEL_CAP, 0),
      "right",
    );
    this.label(
      P,
      key + "floor",
      "Floor",
      new vec3(deckL * this.s, -D * this.s - 0.3 * this.s - LABEL_CAP * 1.2, 0),
      "left",
      withAlpha(COLOR.text, 0.85),
    );
  }

  // ---- side elevation ----

  /**
   * Where the side view's stack labels go (local units), for a stack drawn to
   * `need`: each at the midpoint of its own bar. Where bars are too thin for
   * that, labels move up, never down, so the last one (the margin) stays on its
   * bar. "Need" and the difference sit under a divider below the stack and the
   * difference block.
   */
  private stackLayout(
    r: SideResult,
    s: number,
    need: number,
  ): { ys: number[]; dividerY: number; needY: number; diffY: number } {
    const k = r.required > 0 ? need / r.required : 1;
    let y = 0;
    const ys = r.segments.map((seg) => {
      const h = seg.metres * k;
      y += h;
      return -(y - h / 2) * s;
    });
    for (let i = ys.length - 2; i >= 0; i--) {
      ys[i] = Math.max(ys[i], ys[i + 1] + STACK_LABEL_GAP);
    }
    const lowest = ys.length > 0 ? ys[ys.length - 1] : 0;
    const dividerY = Math.min(lowest - 1.0, -Math.max(need, r.deck) * s - 0.5);
    const needY = dividerY - 1.1;
    return { ys, dividerY, needY, diffY: needY - 1.6 };
  }

  private diffText(r: SideResult): string {
    return r.required > r.deck ? formatMetresUp(-r.spare) + " short" : formatSpare(r.spare);
  }

  /** The side view's plate at scale s: drawing, every label, the tag band and Replay room. */
  private sideRect(r: SideResult, s: number, fromNeed: number): PlateRect {
    const D = r.deck;
    const lw = Math.max(
      labelWidth("Need " + formatMetresUp(r.required), LABEL_CAP),
      labelWidth(this.diffText(r), LABEL_CAP),
      ...r.segments.map((g) => labelWidth(g.text, STACK_CAP)),
    );
    const leftLabels = Math.max(labelWidth("3.00 m", LABEL_CAP), labelWidth("Margin", LABEL_CAP));
    const left =
      Math.min(-1.5 * s, (SIDE_DROP_X - MARGIN_LABEL_INSET_M) * s - leftLabels) - PLATE_MARGIN;
    const right = this.stackOutM * s + STACK_LABEL_OUT + lw + PLATE_MARGIN;
    const drawingTop = Math.max(
      (Math.max(r.anchorH, 0) + 0.14) * s + 0.8,
      0.3 * s + LABEL_CAP * 1.7,
    );
    // Replay sits top-right, above the first stack label (nothing else is drawn there).
    const first = this.stackLayout(r, s, Math.min(r.required, fromNeed)).ys[0];
    const top = Math.max(drawingTop + TAG_BAND, first + STACK_CAP + REPLAY_ICON + 1.0);
    const low = this.stackLayout(r, s, Math.max(r.required, fromNeed));
    const bottom =
      Math.min(
        -Math.max(D, r.feetDepth, r.required) * s - 0.3,
        -(D + 0.3) * s - LABEL_CAP * 2.1,
        -D * s - 1.6,
        low.diffY - LABEL_CAP * 0.9,
      ) - PLATE_MARGIN;
    return { left, right, top, bottom };
  }

  private drawSide(): void {
    if (!this.unlitMaterial || !this.side || !this.res) {
      return;
    }
    const r = this.res;
    const P = this.side;
    const D = r.deck;
    const deckL = -1.5;
    const floorR = this.stackOutM - 0.35;
    this.setPlate(this.sideRect(r, this.s, this.fromNeed));
    // The hatching stops left of where the figure meets the floor, so the floor-hit ring is clear of it.
    this.drawGround(P, D, deckL, floorR, this.outFromEdgeM - 0.5, "", -0.62);

    // Safety margin: a band above the floor, so a fall that ends in it reads as short. Its
    // dashed top line is named, and breaks around the Drop stem and the figure.
    const marginY = -D + r.margin;
    const dx = SIDE_DROP_X;
    const band = new LineMesh();
    band.addQuad(
      this.m(deckL, marginY),
      this.m(floorR, marginY),
      this.m(floorR, -D),
      this.m(deckL, -D),
    );
    this.mesh(P, "MarginBand", band, "marginFill", withAlpha(COLOR.steel, 0.22), ORDER.hudLine - 1);
    const bandTop = new LineMesh();
    const facing = new vec3(0, 0, 1);
    for (const [from, to] of [
      [deckL, dx - 0.2],
      [this.outFromEdgeM + FIGURE_HALF_WIDTH_M + 0.1, floorR],
    ]) {
      bandTop.addDashedRibbon([this.m(from, marginY), this.m(to, marginY)], 0.14, facing, 0.6, 0.4);
    }
    this.mesh(P, "MarginTop", bandTop, "marginLine", withAlpha(COLOR.steel, 0.9), ORDER.hudLine);
    this.label(
      P,
      "band",
      "Margin",
      new vec3(
        (dx - MARGIN_LABEL_INSET_M) * this.s,
        marginY * this.s + LABEL_CAP * MARGIN_LABEL_LIFT,
        0,
      ),
      "right",
      COLOR.steel,
    );

    const steel = new LineMesh();
    this.addDropStem(steel, dx, D);
    if (r.anchorH > 2.5) {
      steel.addSegment(this.m(-0.8, r.anchorH + 0.12), this.m(0.8, r.anchorH + 0.12), 0.5);
    } else if (r.anchorH > 0.05) {
      steel.addSegment(this.m(-0.3, 0), this.m(-0.3, r.anchorH + 0.1), 0.25);
      steel.addSegment(this.m(-0.3, r.anchorH + 0.05), this.m(-0.08, r.anchorH + 0.05), 0.2);
    }
    this.mesh(P, "Rig", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    const ring = new LineMesh();
    ring.addRing(this.m(0, r.anchorH), facing, 0.6, 0.22, 20);
    this.mesh(P, "AnchorRing", ring, "ice", COLOR.ice, ORDER.hudLine + 2);
    this.label(
      P,
      "drop",
      this.dropLabel(D),
      this.m(dx - 0.2, -D / 2 + 0.5),
      "right",
      withAlpha(COLOR.text, 0.9),
    );
  }

  /** The "Drop" dimension's stem with its end ticks, from the deck down to the floor at x metres. */
  private addDropStem(mesh: LineMesh, x: number, D: number): void {
    mesh.addSegment(this.m(x, 0), this.m(x, -D), 0.15);
    mesh.addSegment(this.m(x - 0.15, 0), this.m(x + 0.15, 0), 0.15);
    mesh.addSegment(this.m(x - 0.15, -D), this.m(x + 0.15, -D), 0.15);
  }

  private dropLabel(D: number): string {
    return "Drop\n" + formatMetresDown(D);
  }

  /** Draws the moving parts: figure, rope, the stack drawn to the shown need, the block, labels. */
  private updateDynamic(): void {
    if (!this.unlitMaterial || !this.side || !this.res) {
      return;
    }
    const r = this.res;
    const P = this.side;
    const D = r.deck;
    if (!this.dyn) {
      this.dyn = new SegmentSet(2);
      showMesh(child(P, "Rope"), this.dyn.getMesh(), this.mat("rope", COLOR.ice)).setRenderOrder(
        ORDER.hudLine + 3,
      );
    }
    // Figure and rope.
    const through = this.shownDepth > D + 1e-3;
    const fx = -0.3 + (this.outFromEdgeM + 0.3) * this.shownOut;
    if (this.sideFigure) {
      const sc = this.s / 100;
      this.sideFigure.root.getTransform().setLocalScale(new vec3(sc, sc, sc));
      this.sideFigure.root.getTransform().setLocalPosition(this.m(fx, -this.shownDepth));
      this.sideFigure.body.mainPass.baseColor = through ? COLOR.amber : COLOR.bone;
    }
    const dRingY = -this.shownDepth + FIGURE_DRING_HEIGHT_CM / 100;
    this.dyn.set(0, this.m(0, r.anchorH), this.m(fx + 0.11, dRingY), 0.25);
    this.dyn.set(1, vec3.zero(), vec3.zero(), 0);
    this.dyn.commit();
    const strike = child(P, "FloorStrike");
    if (through) {
      const sr = new LineMesh();
      sr.addRing(this.m(this.outFromEdgeM, -D), new vec3(0, 0, 1), 1.25, 0.3, 20);
      this.mesh(P, "FloorStrike", sr, "amber", COLOR.amber, ORDER.hudLine + 7);
    }
    strike.enabled = through;

    // The stack: segments from the deck down, scaled to the shown need.
    const x = this.stackOutM;
    const k = r.required > 0 ? this.shownNeed / r.required : 1;
    const stack = new LineMesh();
    const stackAlt = new LineMesh();
    const lx = x * this.s + STACK_LABEL_OUT;
    const lay = this.stackLayout(r, this.s, this.shownNeed);
    // A short leader from each bar's midpoint to its label (labels are pushed apart, bars are not).
    const leaders = new LineMesh();
    const leader = (fromY: number, toY: number): void => {
      leaders.addSegment(
        new vec3((x + STACK_HALF_M) * this.s + 0.15, fromY, 0),
        new vec3(lx - 0.25, toY, 0),
        0.08,
      );
    };
    let y = 0;
    r.segments.forEach((seg, i) => {
      const h = seg.metres * k;
      leader(-(y + h / 2) * this.s, lay.ys[i]);
      (i % 2 === 0 ? stack : stackAlt).addQuad(
        this.m(x - STACK_HALF_M, -y),
        this.m(x + STACK_HALF_M, -y),
        this.m(x + STACK_HALF_M, -y - h),
        this.m(x - STACK_HALF_M, -y - h),
      );
      stack.addSegment(this.m(x - 0.2, -y), this.m(x + 0.2, -y), 0.12);
      y += h;
    });
    stack.addSegment(this.m(x - 0.25, -y), this.m(x + 0.25, -y), 0.2);
    this.mesh(P, "Stack", stack, "stackA", withAlpha(COLOR.ice, 0.9), ORDER.hudLine + 4);
    // Every segment is a visible bar: alternate ones a step dimmer, so each reads as its own.
    this.mesh(P, "StackAlt", stackAlt, "stackB", withAlpha(COLOR.ice, 0.6), ORDER.hudLine + 4);
    // Difference block between the floor and the end of the stack: amber short, mint spare,
    // and no verdict colour while the figure is still rising to the new result.
    const verdict =
      this.anim === "rise" || this.spareWithheld
        ? NO_VERDICT
        : r.required > D
          ? COLOR.amber
          : COLOR.mint;
    let lo = Math.min(-D, -this.shownNeed) * this.s;
    let hi = Math.max(-D, -this.shownNeed) * this.s;
    if (hi - lo < 0.6) {
      const mid = (hi + lo) / 2;
      lo = mid - 0.3;
      hi = mid + 0.3;
    }
    const bx = x * this.s;
    const block = new LineMesh();
    block.addQuad(
      new vec3(bx - 0.4, lo, 0),
      new vec3(bx + 0.4, lo, 0),
      new vec3(bx + 0.4, hi, 0),
      new vec3(bx - 0.4, hi, 0),
    );
    this.mesh(P, "DifferenceBlock", block, "block", verdict, ORDER.hudLine + 5);
    // The spare (or short) bar is named by the result line below, on its own leader.
    leader((lo + hi) / 2, lay.diffY);
    this.mesh(P, "StackLeaders", leaders, "divider", withAlpha(COLOR.steel, 0.9), ORDER.hudLine);

    // Labels right of the stack (nothing else is drawn there), kept apart.
    r.segments.forEach((seg, i) => {
      while (this.stackTexts.length <= i) {
        this.stackTexts.push(
          makeText(child(P, "Stack_" + this.stackTexts.length), "", {
            capCm: STACK_CAP,
            align: "left",
          }),
        );
      }
      const t = this.stackTexts[i];
      t.text = seg.text;
      // The margin's label takes the band's colour, so the band above the floor is named.
      const isMargin = i === r.segments.length - 1 && seg.text.indexOf("Margin") === 0;
      setTextColor(t, isMargin ? COLOR.steel : COLOR.text, isMargin ? 1 : 0.9);
      if (isMargin) {
        this.labels.margin = t;
      }
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(lx, lay.ys[i], 0.2));
      t.getSceneObject().enabled = true;
    });
    for (let i = r.segments.length; i < this.stackTexts.length; i++) {
      this.stackTexts[i].getSceneObject().enabled = false;
    }
    const needText = "Need " + formatMetresUp(r.required);
    const diffText = this.diffText(r);
    const divider = new LineMesh();
    divider.addSegment(
      new vec3(lx, lay.dividerY, 0),
      new vec3(
        lx + Math.max(labelWidth(needText, LABEL_CAP), labelWidth(diffText, LABEL_CAP)),
        lay.dividerY,
        0,
      ),
      0.08,
    );
    this.mesh(P, "StackDivider", divider, "divider", withAlpha(COLOR.steel, 0.9), ORDER.hudLine);
    this.label(P, "need", needText, new vec3(lx, lay.needY, 0), "left", COLOR.ice);
    this.label(P, "diff", diffText, new vec3(lx, lay.diffY, 0), "left", verdict);
  }

  // ---- free fall too long ----

  private freeRect(v: FreeFallView, s: number): PlateRect {
    const lowest = v.dRingH - v.freeFall;
    const lw = Math.max(
      labelWidth("Rated " + formatMetresDown(v.limit), LABEL_CAP),
      labelWidth("Falls " + formatMetresUp(v.freeFall) + "\nbefore it tightens", LABEL_CAP),
    );
    const left = -1.5 * s - PLATE_MARGIN;
    const right = 1.5 * s + 0.8 + lw + PLATE_MARGIN;
    const top = Math.max((v.dRingH + 0.25) * s + TAG_BAND, 0.3 * s + LABEL_CAP * 1.7 + TAG_BAND);
    const D = v.deck;
    const bottom =
      Math.min(
        -(D + 0.3) * s - LABEL_CAP * 2.1,
        lowest * s - 0.6,
        ((v.dRingH - v.limit + lowest) / 2) * s - 0.4 - LABEL_CAP * 1.8,
      ) - PLATE_MARGIN;
    return { left, right, top, bottom };
  }

  private drawFreeFall(): void {
    if (!this.unlitMaterial || !this.free || !this.ff) {
      return;
    }
    const v = this.ff;
    const P = this.free;
    const D = v.deck;
    const deckL = -1.5;
    const floorR = 1.7;
    const lowest = v.dRingH - v.freeFall;
    this.setPlate(this.freeRect(v, this.s));
    this.drawGround(P, D, deckL, floorR, floorR - 0.4, "ff", -0.72);
    const drop = new LineMesh();
    this.addDropStem(drop, FREE_DROP_X, D);
    this.mesh(P, "ffDrop", drop, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    this.label(
      P,
      "ffDropLabel",
      this.dropLabel(D),
      this.m(FREE_DROP_X + 0.2, -D + 0.55),
      "left",
      withAlpha(COLOR.text, 0.9),
    );
    // The wearer standing at the edge, the anchor at their feet, the rope hanging slack.
    const fx = -0.35;
    if (this.freeFigure) {
      const sc = this.s / 100;
      this.freeFigure.root.getTransform().setLocalScale(new vec3(sc, sc, sc));
      this.freeFigure.root.getTransform().setLocalPosition(this.m(fx, 0));
      this.freeFigure.body.mainPass.baseColor = COLOR.bone;
    }
    const ring = new LineMesh();
    ring.addRing(this.m(0, v.anchorH + 0.06), new vec3(0, 0, 1), 0.6, 0.22, 20);
    this.mesh(P, "ffAnchor", ring, "ice", COLOR.ice, ORDER.hudLine + 2);
    const sag: vec3[] = [];
    const a = this.m(0, v.anchorH + 0.06);
    const b = this.m(fx + 0.11, v.dRingH);
    const lowY = Math.min(a.y, b.y) - 0.6 * this.s;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const px = a.x + (b.x - a.x) * t;
      const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * lowY + t * t * b.y;
      sag.push(new vec3(px + 0.5 * this.s * Math.sin(Math.PI * t), py, 0));
    }
    const rope = new LineMesh();
    rope.addPolyline(sag, 0.25);
    this.mesh(P, "ffRope", rope, "rope", COLOR.ice, ORDER.hudLine + 3);
    // Brackets from the D-ring: the fall before the rope tightens, against the rating.
    const bx1 = 0.9;
    const bx2 = 1.5;
    const fall = new LineMesh();
    fall.addSegment(this.m(bx1, v.dRingH), this.m(bx1, lowest), 0.22);
    fall.addSegment(this.m(bx1 - 0.15, v.dRingH), this.m(bx1 + 0.15, v.dRingH), 0.22);
    fall.addSegment(this.m(bx1 - 0.15, lowest), this.m(bx1 + 0.15, lowest), 0.22);
    this.mesh(P, "ffFallBracket", fall, "amber", COLOR.amber, ORDER.hudLine + 4);
    const rating = new LineMesh();
    const ratedEnd = v.dRingH - v.limit;
    rating.addSegment(this.m(bx2, v.dRingH), this.m(bx2, ratedEnd), 0.22);
    rating.addSegment(this.m(bx2 - 0.15, v.dRingH), this.m(bx2 + 0.15, v.dRingH), 0.22);
    rating.addSegment(this.m(bx2 - 0.15, ratedEnd), this.m(bx2 + 0.15, ratedEnd), 0.22);
    this.mesh(P, "ffRatingBracket", rating, "iceLine", COLOR.ice, ORDER.hudLine + 4);
    const dash = new LineMesh();
    dash.addDashedRibbon(
      [this.m(fx, v.dRingH), this.m(bx2 + 0.2, v.dRingH)],
      0.1,
      new vec3(0, 0, 1),
      0.4,
      0.3,
    );
    this.mesh(P, "ffDRingLine", dash, "dRingLine", withAlpha(COLOR.text, 0.5), ORDER.hudLine + 1);
    const lx = bx2 * this.s + 0.8;
    this.label(
      P,
      "ffRating",
      "Rated " + formatMetresDown(v.limit),
      new vec3(lx, ((v.dRingH + ratedEnd) / 2) * this.s, 0),
      "left",
      COLOR.ice,
    );
    this.label(
      P,
      "ffFall",
      "Falls " + formatMetresUp(v.freeFall) + "\nbefore it tightens",
      new vec3(lx, ((ratedEnd + lowest) / 2) * this.s - 0.4, 0),
      "left",
      COLOR.amber,
    );
  }

  // ---- front elevation (swing) ----

  /** Where the swing starts in the drawing: the wearer's r, but always clear of the column. */
  private swingStartR(w: SwingResult): number {
    return Math.min(w.r, w.nearFace - FIGURE_HALF_WIDTH_M - SWING_START_CLEAR_M);
  }

  private frontRect(w: SwingResult, s: number): PlateRect {
    const colRight = w.nearFace + w.obstacleWidth;
    const lw = labelWidth(this.columnLabel(w), LABEL_CAP);
    const left = -2.2 * s - PLATE_MARGIN;
    const right = Math.max(
      colRight * s + 0.6 + lw + PLATE_MARGIN,
      (colRight + 0.3) * s + 0.8 + REPLAY_ICON + 0.6,
    );
    const top = (w.anchorH + 0.25) * s + TAG_BAND;
    const bottom = -w.deck * s - 0.15 * s - LABEL_CAP * 2.1 - PLATE_MARGIN;
    return { left, right, top, bottom };
  }

  private columnLabel(w: SwingResult): string {
    // Same words as before; broken over three short lines so the plate stays narrow.
    return w.label + "\n" + formatFromAnchor(w.nearFace).replace(" from ", " from\n");
  }

  private drawFront(): void {
    if (!this.unlitMaterial || !this.front || !this.swing) {
      return;
    }
    const w = this.swing;
    const F = this.front;
    const h = w.anchorH - w.dRingH;
    const r0 = this.swingStartR(w);
    const L = Math.sqrt(h * h + r0 * r0);
    const colRight = w.nearFace + w.obstacleWidth;
    const rect = this.frontRect(w, this.s);
    this.setPlate(rect);
    const right = rect.right / this.s - 0.1;
    // The deck line is drawn per frame (it breaks around the figure); the beam and floor are fixed.
    const steel = new LineMesh();
    steel.addSegment(this.m(-0.9, w.anchorH + 0.12), this.m(colRight + 0.3, w.anchorH + 0.12), 0.5);
    steel.addSegment(this.m(-2.2, -w.deck), this.m(w.nearFace, -w.deck), 0.3);
    steel.addSegment(this.m(colRight, -w.deck), this.m(right, -w.deck), 0.3);
    this.mesh(F, "Steel", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    // Column, amber.
    const col = new LineMesh();
    col.addQuad(
      this.m(w.nearFace, -w.deck),
      this.m(colRight, -w.deck),
      this.m(colRight, w.anchorH),
      this.m(w.nearFace, w.anchorH),
    );
    this.mesh(F, "ColumnFill", col, "colFill", withAlpha(COLOR.amber, 0.22), ORDER.hudLine + 1);
    const colEdge = new LineMesh();
    colEdge.addSegment(this.m(w.nearFace, -w.deck), this.m(w.nearFace, w.anchorH), 0.3);
    colEdge.addSegment(this.m(colRight, -w.deck), this.m(colRight, w.anchorH), 0.3);
    this.mesh(F, "ColumnEdge", colEdge, "amber", COLOR.amber, ORDER.hudLine + 2);
    // Swing path: dashed arc of the D-ring around the anchor, from the start through the bottom and back.
    const theta0 = Math.atan2(r0, h);
    const arc: vec3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = -theta0 + (2 * theta0 * i) / 40;
      arc.push(this.m(Math.sin(t) * L, w.anchorH - Math.cos(t) * L));
    }
    const arcMesh = new LineMesh();
    arcMesh.addDashedRibbon(arc, 0.25, new vec3(0, 0, 1), 0.7, 0.45);
    this.mesh(F, "Arc", arcMesh, "amberArc", COLOR.amber, ORDER.hudLine + 3);
    const ring = new LineMesh();
    ring.addRing(this.m(0, w.anchorH), new vec3(0, 0, 1), 0.6, 0.22, 20);
    this.mesh(F, "AnchorRing", ring, "ice", COLOR.ice, ORDER.hudLine + 3);
    // Distance from under the anchor to the column's near face, just above the floor (the
    // swinging figure never reaches down there, so the two never cross).
    const dy = -w.deck + 0.3;
    const dim = new LineMesh();
    dim.addSegment(this.m(0, dy), this.m(w.nearFace, dy), 0.12);
    dim.addSegment(this.m(0, dy - 0.13), this.m(0, dy + 0.13), 0.12);
    dim.addSegment(this.m(w.nearFace, dy - 0.13), this.m(w.nearFace, dy + 0.13), 0.12);
    this.mesh(F, "ColumnDim", dim, "amberDim", COLOR.amber, ORDER.hudLine + 3);
    // Strike mark: on the column's centre line at the height the body meets it; shown only at the
    // strike, drawn under the figure so it never hides the arm.
    const sy = this.strikeHeight(w);
    const strike = new LineMesh();
    const c = this.m(w.nearFace + w.obstacleWidth / 2, sy);
    const k = Math.min(0.55, (w.obstacleWidth * this.s) / 2 + 0.25);
    strike.addSegment(c.add(new vec3(-k, -k, 0)), c.add(new vec3(k, k, 0)), 0.26);
    strike.addSegment(c.add(new vec3(-k, k, 0)), c.add(new vec3(k, -k, 0)), 0.26);
    this.mesh(F, "Strike", strike, "amber", COLOR.amber, ORDER.hudLine + 5);
    this.label(
      F,
      "column",
      this.columnLabel(w),
      new vec3(colRight * this.s + 0.6, -w.deck * 0.5 * this.s, 0),
      "left",
      COLOR.amber,
    );
    this.label(F, "fdeck", "Roof", new vec3(-2.1 * this.s, -LABEL_CAP * 1.1, 0), "left");
    this.label(
      F,
      "ffloor",
      "Floor",
      new vec3(-2.1 * this.s, -w.deck * this.s - 0.15 * this.s - LABEL_CAP * 1.1, 0),
      "left",
      withAlpha(COLOR.text, 0.85),
    );
    if (!this.frontDyn) {
      this.frontDyn = new SegmentSet(4);
      showMesh(
        child(F, "Rope"),
        this.frontDyn.getMesh(),
        this.mat("rope", COLOR.ice),
      ).setRenderOrder(ORDER.hudLine + 3);
      this.frontDeck = new SegmentSet(3);
      showMesh(
        child(F, "DeckLine"),
        this.frontDeck.getMesh(),
        this.mat("steel", withAlpha(COLOR.steel, 0.8)),
      ).setRenderOrder(ORDER.hudLine);
    }
  }

  private frontDeck: SegmentSet | null = null;

  /** D-ring height when the body's side meets the column's near face. */
  private strikeHeight(w: SwingResult): number {
    const h = w.anchorH - w.dRingH;
    const r0 = this.swingStartR(w);
    const L = Math.sqrt(h * h + r0 * r0);
    const reach = Math.min(L, w.nearFace - FIGURE_HALF_WIDTH_M);
    return w.anchorH - Math.sqrt(Math.max(0, L * L - reach * reach));
  }

  /**
   * Pendulum position at clip fraction t: starts at the wearer (beside the
   * column), swings through to the far side and back into the column; the
   * strike mark shows only once the body meets it.
   */
  private updateFront(t: number): void {
    if (!this.swing || !this.frontDyn || !this.front) {
      return;
    }
    const w = this.swing;
    const h = w.anchorH - w.dRingH;
    const r0 = this.swingStartR(w);
    const L = Math.sqrt(h * h + r0 * r0);
    const theta0 = Math.atan2(r0, h);
    const thetaHit = Math.asin(Math.min(1, (w.nearFace - FIGURE_HALF_WIDTH_M) / L));
    // Down and across (0..0.5), back up into the column (0.5..1).
    let theta: number;
    if (t < 0.5) {
      theta = theta0 * Math.cos(Math.PI * (t / 0.5));
    } else {
      const k = (t - 0.5) / 0.5;
      theta = -theta0 + (theta0 + thetaHit) * easeInOut(k);
    }
    const dRing = new vec3(Math.sin(theta) * L, w.anchorH - Math.cos(theta) * L, 0);
    if (this.frontFigure) {
      const sc = this.s / 100;
      this.frontFigure.root.getTransform().setLocalScale(new vec3(sc, sc, sc));
      this.frontFigure.root.getTransform().setLocalPosition(this.m(dRing.x, dRing.y - w.dRingH));
      this.frontFigure.root
        .getTransform()
        .setLocalRotation(quat.angleAxis(theta, new vec3(0, 0, 1)));
    }
    this.frontDyn.set(0, this.m(0, w.anchorH), this.m(dRing.x, dRing.y), 0.25);
    this.frontDyn.commit();
    // The deck line breaks where the hanging figure crosses it, and at the column.
    if (this.frontDeck) {
      const feet = dRing.y - w.dRingH;
      const crosses = feet < 0.02 && feet + 1.85 > -0.02;
      const gl = dRing.x - 0.38;
      const gr = dRing.x + 0.38;
      const none = vec3.zero();
      if (crosses && gr > -2.2 && gl < w.nearFace) {
        this.frontDeck.set(0, this.m(-2.2, 0), this.m(Math.max(-2.2, gl), 0), gl > -2.2 ? 0.4 : 0);
        this.frontDeck.set(
          1,
          this.m(Math.min(w.nearFace, gr), 0),
          this.m(w.nearFace, 0),
          gr < w.nearFace ? 0.4 : 0,
        );
      } else {
        this.frontDeck.set(0, this.m(-2.2, 0), this.m(w.nearFace, 0), 0.4);
        this.frontDeck.set(1, none, none, 0);
      }
      const right = this.plateRect.right / this.s - 0.1;
      this.frontDeck.set(2, this.m(w.nearFace + w.obstacleWidth, 0), this.m(right, 0), 0.4);
      this.frontDeck.commit();
    }
    const strike = child(this.front, "Strike");
    strike.enabled = t >= 0.985;
  }

  private tick(): void {
    if (!this.visible || this.anim === "none") {
      return;
    }
    this.animT += getDeltaTime();
    if (this.freezeKind === this.anim) {
      const len =
        this.anim === "rise" ? Math.max(0.1, this.riseSeconds) : Math.max(0.5, this.fallSeconds);
      this.animT = Math.min(
        this.animT,
        this.freezeAt * len - 1e-3 + (this.freezeAt >= 1 ? 2e-3 : 0),
      );
    }
    if (this.anim === "swing") {
      const t = Math.min(1, this.animT / Math.max(0.5, this.fallSeconds));
      this.updateFront(t);
      if (t >= 1) {
        this.anim = "none";
        this.played = true;
      }
      this.applyMode();
      return;
    }
    if (!this.res) {
      this.anim = "none";
      return;
    }
    if (this.anim === "fall") {
      const t = Math.min(1, this.animT / Math.max(0.5, this.fallSeconds));
      const keys = this.res.timeline;
      let i = 0;
      while (i < keys.length - 2 && t > keys[i + 1].at) i++;
      const a = keys[i];
      const b = keys[Math.min(keys.length - 1, i + 1)];
      const u = b.at > a.at ? Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at))) : 1;
      // Free fall accelerates; the later phases ease.
      const e = a.key === "stepOff" ? u * u : easeInOut(u);
      this.shownDepth = a.feetDepth + (b.feetDepth - a.feetDepth) * e;
      this.shownOut = a.out + (b.out - a.out) * e;
      this.shownNeed = this.res.required;
      if (t >= 1) {
        this.anim = "none";
        this.played = true;
        this.shownDepth = this.res.feetDepth;
        this.shownOut = 1;
      }
    } else if (this.anim === "rise") {
      const t = Math.min(1, this.animT / Math.max(0.1, this.riseSeconds));
      const e = easeInOut(t);
      this.shownDepth = this.fromDepth + (this.res.feetDepth - this.fromDepth) * e;
      this.shownNeed = this.fromNeed + (this.res.required - this.fromNeed) * e;
      this.shownOut = 1;
      if (t >= 1) this.anim = "none";
    }
    this.updateDynamic();
    this.applyMode();
  }
}
