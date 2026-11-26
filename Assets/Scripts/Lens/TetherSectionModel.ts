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
 * or mint "0.41 m spare"). The margin band makes "short" with the feet still
 * above the floor read correctly: the fall ends inside the margin.
 * Free fall too long: the figure on the deck clipped to an anchor at its
 * feet, the slack rope, and two brackets from the D-ring: the fall before the
 * rope tightens (amber) against the rating (ice).
 * Front elevation (swing hazard): the figure swings along a dashed amber arc
 * into the column, the strike point marked, "Column 1.00 m from the anchor".
 * The fall and the swing play once in slow motion; Replay plays them again.
 * Inputs: lit body material, flat material. Lives in the interface plane.
 * Fits inside `maxWidthCm` x `maxHeightCm` with its bottom-left corner at this
 * object's origin.
 * Must not: compute clearance; every depth, segment and number comes from Core.
 *
 * Model frame (inside Content): origin at the deck edge at deck level, +X out
 * over the drop (front elevation: +X along the edge towards the column), +Y up.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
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
  COLOR,
  ORDER,
  asInterface,
  child,
  easeInOut,
  flatMaterial,
  makeText,
  pinchOnly,
  setTextColor,
  withAlpha,
} from "./TetherTheme";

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
  @widget(new SliderWidget(1.5, 6, 0.1))
  @hint("Largest model scale, cm per real metre (shrinks to fit)")
  cmPerMetre: number = 6;

  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Tallest the model may be, cm (keeps it inside the narrow view)")
  maxHeightCm: number = 18;

  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Widest the model may be, cm")
  maxWidthCm: number = 20;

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

  @input
  @hint("Where the Replay pill sits, cm from this model's origin (on the rail's tray row)")
  replayPos: vec2 = new vec2(0.8, -4.1);
  @ui.group_end
  readonly onReplay = new Event<void>();

  private content: SceneObject | null = null;
  private side: SceneObject | null = null;
  private front: SceneObject | null = null;
  private free: SceneObject | null = null;
  private sideFigure: FigureParts | null = null;
  private frontFigure: FigureParts | null = null;
  private freeFigure: FigureParts | null = null;
  private replayHost: SceneObject | null = null;
  private slowTag: Text | null = null;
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
    this.createEvent("OnStartEvent").bind(() => this.buildReplay());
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
    const spanY = Math.max(r.anchorH, 0) + 0.6 + Math.max(r.deck, r.required, r.feetDepth) + 0.9;
    const spanX = 1.5 + 1.7 + this.stackOutM + 0.4;
    this.s = this.fitScale(spanX, spanY, 9.0);
    this.fromDepth = wasSide ? this.shownDepth : r.feetDepth;
    this.fromNeed = wasSide ? this.shownNeed : r.required;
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
    this.anim = "none";
    const lowest = v.dRingH - v.freeFall;
    const spanY = v.dRingH + 0.5 + Math.max(v.deck, -lowest) + 0.9;
    this.s = this.fitScale(4.4, spanY, 8.5);
    this.drawFreeFall();
    this.applyMode();
  }

  /** Front elevation for a swing hazard; plays the pendulum once. */
  showSwing(w: SwingResult): void {
    this.mode = "front";
    this.swing = w;
    const spanY = w.anchorH + 0.6 + w.deck + 0.9;
    const spanX = 2.2 + w.nearFace + w.obstacleWidth + 0.6;
    this.s = this.fitScale(spanX, spanY, 7.5);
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

  /** Plays the current animation again (the Replay pill). */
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

  /** A model label by key (tests): "margin", "column", "ffFall", "ffRating", ... */
  getLabel(key: string): string {
    const t = this.labels[key];
    return t && t.getSceneObject().isEnabledInHierarchy ? t.text : "";
  }

  /** The stack labels as shown, top to bottom. */
  getStackLabels(): string[] {
    return this.stackTexts.filter((t) => t.getSceneObject().enabled).map((t) => t.text);
  }

  // ---- drawing helpers ----

  /** Scale (cm per metre) so a drawing spanX x spanY metres plus `labelCm` of labels fits the box. */
  private fitScale(spanX: number, spanY: number, labelCm: number): number {
    return Math.min(
      this.cmPerMetre,
      this.maxHeightCm / spanY,
      Math.max(0.5, this.maxWidthCm - labelCm) / spanX,
    );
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
        capCm: CAP.modelLabel,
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
  private setPlate(left: number, right: number, top: number, bottom: number): void {
    if (!this.content) {
      return;
    }
    const obj = child(this.content, "ModelPlate");
    if (!this.plate) {
      this.plate = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      this.plate.cornerRadius = 1.4;
      this.plate.blendMode = 1;
      this.plate.backgroundColor = withAlpha(COLOR.plate, 0.82);
      this.plate.initialize();
      asInterface(this.plate, ORDER.hudPlate);
    }
    this.plate.size = new vec2(right - left, top - bottom);
    obj.getTransform().setLocalPosition(new vec3((left + right) / 2, (top + bottom) / 2, -0.4));
    this.content.getTransform().setLocalPosition(new vec3(-left, -bottom, 0));
    this.plateLeft = left;
    this.plateBottom = bottom;
    this.placeTag();
  }

  private plateLeft = 0;
  private plateBottom = 0;

  /** The "Slow-motion replay" tag sits just under the model's plate, clear of the drawing. */
  private placeTag(): void {
    if (this.slowTag) {
      this.slowTag
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(this.plateLeft + 0.6, this.plateBottom - 1.0, 0.2));
    }
  }

  private buildReplay(): void {
    if (this.replayHost) {
      return;
    }
    this.replayHost = child(this.sceneObject, "ReplayButton");
    this.replayHost
      .getTransform()
      .setLocalPosition(new vec3(this.replayPos.x, this.replayPos.y, 0));
    const vis = child(this.replayHost, "Visual");
    const r = child(vis, "Pill").createComponent(
      RoundedRectangle.getTypeName(),
    ) as RoundedRectangle;
    r.size = new vec2(6.5, 6.5);
    r.cornerRadius = 1.6;
    r.blendMode = 1;
    r.backgroundColor = withAlpha(COLOR.ice, 0.08);
    r.border = true;
    r.borderSize = 0.25;
    r.borderColor = withAlpha(COLOR.ice, 0.9);
    r.initialize();
    asInterface(r, ORDER.hudPlate + 1);
    makeText(child(vis, "Label"), "Replay", { capCm: CAP.chipValue, align: "center" });
    const b = this.replayHost.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape: "Rectangle", style: "Ghost" });
    b.size = new vec3(6.5, 6.5, 1);
    b.initialize();
    pinchOnly(b);
    b.onTriggerUp.add(() => {
      this.replay();
      this.onReplay.invoke();
    });
    if (this.content) {
      this.slowTag = makeText(child(this.content, "SlowMotionTag"), "Slow-motion replay", {
        capCm: CAP.chipCaption,
        color: withAlpha(COLOR.text, 0.75),
        align: "left",
      });
      this.placeTag();
    }
    this.applyMode();
  }

  /** Moves the Replay pill (TetherMain puts it at the left end of the rail row). */
  setReplayPosition(local: vec3): void {
    this.buildReplay();
    if (this.replayHost) {
      this.replayHost.getTransform().setLocalPosition(local);
    }
  }

  /** Hides the Replay pill (while a tray or the sources card is open). */
  setReplayAllowed(on: boolean): void {
    this.replayAllowed = on;
    this.applyMode();
  }

  private replayAllowed = true;

  private applyMode(): void {
    if (this.side) this.side.enabled = this.visible && this.mode === "side";
    if (this.front) this.front.enabled = this.visible && this.mode === "front";
    if (this.free) this.free.enabled = this.visible && this.mode === "free";
    if (this.replayHost)
      this.replayHost.enabled = this.visible && this.mode !== "free" && this.replayAllowed;
    if (this.slowTag)
      this.slowTag.getSceneObject().enabled =
        this.visible && this.anim !== "none" && this.anim !== "rise";
  }

  /** Deck slab, deck face and floor line with ground ticks; the floor stops short of the stack labels. */
  private drawGround(P: SceneObject, D: number, deckL: number, floorR: number, key: string): void {
    const slab = new LineMesh();
    slab.addQuad(this.m(deckL, 0), this.m(0, 0), this.m(0, -0.3), this.m(deckL, -0.3));
    this.mesh(P, key + "Slab", slab, "slab", withAlpha(COLOR.steel, 0.35), ORDER.hudLine);
    const topLine = new LineMesh();
    topLine.addSegment(this.m(deckL, 0), this.m(0, 0), 0.4);
    this.mesh(P, key + "SlabTop", topLine, "white", COLOR.text, ORDER.hudLine + 1);
    const steel = new LineMesh();
    steel.addSegment(this.m(0, -0.3), this.m(0, -D), 0.2);
    steel.addSegment(this.m(deckL, -D), this.m(floorR, -D), 0.5);
    for (let i = 0; i < 5; i++) {
      const x = deckL + 0.4 + i * ((floorR - deckL - 0.8) / 4);
      steel.addSegment(this.m(x, -D), this.m(x - 0.3, -D - 0.3), 0.2);
    }
    this.mesh(P, key + "Steel", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    this.label(P, key + "deck", "Deck", this.m(deckL + 0.1, 0.5), "left");
    this.label(
      P,
      key + "floor",
      "Floor",
      this.m(deckL + 0.05, -D - 0.75),
      "left",
      withAlpha(COLOR.text, 0.85),
    );
  }

  // ---- side elevation ----

  private drawSide(): void {
    if (!this.unlitMaterial || !this.side || !this.res) {
      return;
    }
    const r = this.res;
    const P = this.side;
    const D = r.deck;
    const deckL = -1.5;
    const floorR = this.stackOutM - 0.35;
    const top = Math.max(r.anchorH, 0) + 0.6;
    const bottom = -Math.max(D, r.required, r.feetDepth) - 0.9;
    this.setPlate(
      (deckL - 1.7) * this.s,
      this.stackOutM * this.s + 9.0,
      top * this.s,
      bottom * this.s - 0.6,
    );
    this.drawGround(P, D, deckL, floorR, "");

    // Safety margin: a band above the floor, so a fall that ends in it reads as short.
    const band = new LineMesh();
    band.addQuad(
      this.m(deckL, -D + r.margin),
      this.m(floorR, -D + r.margin),
      this.m(floorR, -D),
      this.m(deckL, -D),
    );
    this.mesh(P, "MarginBand", band, "marginFill", withAlpha(COLOR.steel, 0.22), ORDER.hudLine - 1);
    const bandTop = new LineMesh();
    bandTop.addDashedRibbon(
      [this.m(deckL, -D + r.margin), this.m(floorR, -D + r.margin)],
      0.14,
      new vec3(0, 0, 1),
      0.6,
      0.4,
    );
    this.mesh(P, "MarginTop", bandTop, "marginLine", withAlpha(COLOR.steel, 0.9), ORDER.hudLine);

    const steel = new LineMesh();
    const dx = -0.6;
    steel.addSegment(this.m(dx, 0), this.m(dx, -D), 0.15);
    steel.addSegment(this.m(dx - 0.15, 0), this.m(dx + 0.15, 0), 0.15);
    steel.addSegment(this.m(dx - 0.15, -D), this.m(dx + 0.15, -D), 0.15);
    if (r.anchorH > 2.5) {
      steel.addSegment(this.m(-0.8, r.anchorH + 0.12), this.m(0.8, r.anchorH + 0.12), 0.5);
    } else if (r.anchorH > 0.05) {
      steel.addSegment(this.m(-0.3, 0), this.m(-0.3, r.anchorH + 0.1), 0.25);
      steel.addSegment(this.m(-0.3, r.anchorH + 0.05), this.m(-0.08, r.anchorH + 0.05), 0.2);
    }
    this.mesh(P, "Rig", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    const ring = new LineMesh();
    ring.addRing(this.m(0, r.anchorH), new vec3(0, 0, 1), 0.6, 0.22, 20);
    this.mesh(P, "AnchorRing", ring, "ice", COLOR.ice, ORDER.hudLine + 2);
    this.label(
      P,
      "drop",
      "Drop\n" + formatMetresDown(D),
      this.m(dx - 0.2, -D / 2 + 0.5),
      "right",
      withAlpha(COLOR.text, 0.9),
    );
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
    let y = 0;
    const mids: number[] = [];
    r.segments.forEach((seg, i) => {
      const h = seg.metres * k;
      (i % 2 === 0 ? stack : stackAlt).addQuad(
        this.m(x - 0.1, -y),
        this.m(x + 0.1, -y),
        this.m(x + 0.1, -y - h),
        this.m(x - 0.1, -y - h),
      );
      stack.addSegment(this.m(x - 0.2, -y), this.m(x + 0.2, -y), 0.12);
      mids.push(y + h / 2);
      y += h;
    });
    stack.addSegment(this.m(x - 0.25, -y), this.m(x + 0.25, -y), 0.2);
    this.mesh(P, "Stack", stack, "stackA", withAlpha(COLOR.ice, 0.9), ORDER.hudLine + 4);
    this.mesh(P, "StackAlt", stackAlt, "stackB", withAlpha(COLOR.ice, 0.45), ORDER.hudLine + 4);
    // Difference block between the floor and the end of the stack.
    const shortNow = this.shownNeed > D;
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
    this.mesh(
      P,
      "DifferenceBlock",
      block,
      "block",
      shortNow ? COLOR.amber : COLOR.mint,
      ORDER.hudLine + 5,
    );

    // Labels right of the stack (nothing else is drawn there), kept 1.3 cm apart.
    const lx = x * this.s + 0.8;
    let lastY = 1e9;
    r.segments.forEach((seg, i) => {
      while (this.stackTexts.length <= i) {
        this.stackTexts.push(
          makeText(child(P, "Stack_" + this.stackTexts.length), "", {
            capCm: CAP.modelLabel * 0.95,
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
      let ly = -mids[i] * this.s;
      if (ly > lastY - 1.3) ly = lastY - 1.3;
      lastY = ly;
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(lx, ly, 0.2));
      t.getSceneObject().enabled = true;
    });
    for (let i = r.segments.length; i < this.stackTexts.length; i++) {
      this.stackTexts[i].getSceneObject().enabled = false;
    }
    const needY = Math.min(lastY - 1.5, -r.required * this.s - 0.2);
    this.label(
      P,
      "need",
      "Need " + formatMetresUp(r.required),
      new vec3(lx, needY, 0),
      "left",
      COLOR.ice,
    );
    const finalShort = r.required > D;
    const diff = finalShort ? formatMetresUp(-r.spare) + " short" : formatSpare(r.spare);
    const diffColor =
      this.anim === "none" || this.anim === "fall"
        ? finalShort
          ? COLOR.amber
          : COLOR.mint
        : shortNow
          ? COLOR.amber
          : COLOR.mint;
    this.label(P, "diff", diff, new vec3(lx, needY - 1.5, 0), "left", diffColor);
  }

  // ---- free fall too long ----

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
    const top = v.dRingH + 0.5;
    const bottom = -Math.max(D, -lowest) - 0.9;
    this.setPlate((deckL - 1.2) * this.s, 2.3 * this.s + 8.5, top * this.s, bottom * this.s - 0.6);
    this.drawGround(P, D, deckL, floorR, "ff");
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

  private drawFront(): void {
    if (!this.unlitMaterial || !this.front || !this.swing) {
      return;
    }
    const w = this.swing;
    const F = this.front;
    const h = w.anchorH - w.dRingH;
    const L = Math.sqrt(h * h + w.r * w.r);
    const right = w.nearFace + w.obstacleWidth + 0.5;
    this.setPlate(
      -2.2 * this.s - 1,
      right * this.s + 7.5,
      (w.anchorH + 0.6) * this.s,
      -w.deck * this.s - 2.0,
    );
    const steel = new LineMesh();
    steel.addSegment(this.m(-2.2, 0), this.m(right, 0), 0.4);
    steel.addSegment(
      this.m(-0.9, w.anchorH + 0.12),
      this.m(w.nearFace + w.obstacleWidth + 0.3, w.anchorH + 0.12),
      0.5,
    );
    steel.addSegment(this.m(-2.2, -w.deck), this.m(right, -w.deck), 0.3);
    this.mesh(F, "Steel", steel, "steel", withAlpha(COLOR.steel, 0.8), ORDER.hudLine);
    // Column, amber.
    const col = new LineMesh();
    col.addQuad(
      this.m(w.nearFace, -w.deck),
      this.m(w.nearFace + w.obstacleWidth, -w.deck),
      this.m(w.nearFace + w.obstacleWidth, w.anchorH),
      this.m(w.nearFace, w.anchorH),
    );
    this.mesh(F, "ColumnFill", col, "colFill", withAlpha(COLOR.amber, 0.22), ORDER.hudLine + 1);
    const colEdge = new LineMesh();
    colEdge.addSegment(this.m(w.nearFace, -w.deck), this.m(w.nearFace, w.anchorH), 0.3);
    colEdge.addSegment(
      this.m(w.nearFace + w.obstacleWidth, -w.deck),
      this.m(w.nearFace + w.obstacleWidth, w.anchorH),
      0.3,
    );
    this.mesh(F, "ColumnEdge", colEdge, "amber", COLOR.amber, ORDER.hudLine + 2);
    // Swing path: dashed arc of the D-ring around the anchor, from the wearer through the bottom and back.
    const theta0 = Math.atan2(w.r, h);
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
    // Distance from under the anchor to the column's near face, along the deck.
    const dim = new LineMesh();
    dim.addSegment(this.m(0, 0.25), this.m(w.nearFace, 0.25), 0.12);
    dim.addSegment(this.m(0, 0.12), this.m(0, 0.38), 0.12);
    dim.addSegment(this.m(w.nearFace, 0.12), this.m(w.nearFace, 0.38), 0.12);
    this.mesh(F, "ColumnDim", dim, "amberDim", COLOR.amber, ORDER.hudLine + 3);
    // Strike point: where the arc meets the column's near face.
    const sy = w.anchorH - Math.sqrt(Math.max(0, L * L - w.nearFace * w.nearFace));
    const strike = new LineMesh();
    const c = this.m(w.nearFace, sy);
    strike.addSegment(c.add(new vec3(-0.7, -0.7, 0)), c.add(new vec3(0.7, 0.7, 0)), 0.28);
    strike.addSegment(c.add(new vec3(-0.7, 0.7, 0)), c.add(new vec3(0.7, -0.7, 0)), 0.28);
    strike.addRing(c, new vec3(0, 0, 1), 1.0, 0.2, 18);
    this.mesh(F, "Strike", strike, "amber", COLOR.amber, ORDER.hudLine + 7);
    this.label(
      F,
      "column",
      w.label + "\n" + formatFromAnchor(w.nearFace),
      this.m(right - 0.2, w.anchorH * 0.55).add(new vec3(0.6, 0, 0)),
      "left",
      COLOR.amber,
    );
    this.label(F, "fdeck", "Deck", this.m(-2.1, 0.45), "left");
    this.label(
      F,
      "ffloor",
      "Floor",
      this.m(-2.1, -w.deck - 0.75),
      "left",
      withAlpha(COLOR.text, 0.85),
    );
    if (!this.frontDyn) {
      this.frontDyn = new SegmentSet(1);
      showMesh(
        child(F, "Rope"),
        this.frontDyn.getMesh(),
        this.mat("rope", COLOR.ice),
      ).setRenderOrder(ORDER.hudLine + 3);
    }
  }

  /** Pendulum position at clip fraction t: starts at the wearer, swings through to the far side and back into the column. */
  private updateFront(t: number): void {
    if (!this.swing || !this.frontDyn) {
      return;
    }
    const w = this.swing;
    const h = w.anchorH - w.dRingH;
    const L = Math.sqrt(h * h + w.r * w.r);
    const theta0 = Math.atan2(w.r, h);
    const thetaHit = Math.asin(Math.min(1, w.nearFace / L));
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
  }

  private tick(): void {
    if (!this.visible || this.anim === "none") {
      return;
    }
    this.animT += getDeltaTime();
    if (this.anim === "swing") {
      const t = Math.min(1, this.animT / Math.max(0.5, this.fallSeconds));
      this.updateFront(t);
      if (t >= 1) this.anim = "none";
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
