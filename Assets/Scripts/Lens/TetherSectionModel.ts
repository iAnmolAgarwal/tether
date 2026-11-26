/**
 * TetherSectionModel: the small model beside the card, the main view of the
 * result (docs/visual-direction.md section 6, plus the story additions).
 *
 * Side elevation (clearance results): deck slab with "Deck", the deck face
 * (one line), the floor with ground ticks, the "Drop" bracket, the anchor and
 * rope, the miniature figure, and the clearance STACK: labelled segments from
 * the deck down (for example Rope 1.83, Absorber 1.07, Stretch 0.30, Margin
 * 0.61) that add up to "Need 3.81 m", with the difference as one solid block
 * (amber "0.81 m short" or mint "0.41 m spare", at least 0.6 cm tall).
 * The fall plays once in slow motion (step off, free fall until the line is
 * taut, deceleration, stretch, rest) with a "slow motion" tag; "Replay" plays
 * it again. A fix (failing to passing) animates the figure rising over 1 s.
 * Front elevation (swing hazard): the figure swings like a pendulum from the
 * wearer's position along a dashed amber arc into the column, the strike
 * point marked, "Column 1.00 m".
 * Inputs: lit body material, flat material. Lives in the HUD plane.
 * Must not: compute clearance; every depth, segment and number comes from Core.
 *
 * Model frame: origin at the deck edge at deck level, +X out over the drop
 * (front elevation: +X along the edge towards the column), +Y up.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { FallKeyframe, formatMetresDown, formatMetresUp, formatSpare } from "../Core/index";
import { LineMesh, SegmentSet, showMesh } from "./TetherGeom";
import { FIGURE_DRING_HEIGHT_CM, FigureParts, buildFigure } from "./TetherFigure";
import {
  CAP,
  COLOR,
  ORDER,
  child,
  easeInOut,
  flatMaterial,
  makeText,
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
  segments: ModelSegment[];
  timeline: FallKeyframe[];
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
  @widget(new SliderWidget(1.5, 5, 0.1))
  @hint("Largest model scale, cm per real metre (shrinks to fit deep drops)")
  cmPerMetre: number = 2.6;

  @input
  @widget(new SliderWidget(12, 30, 0.5))
  @hint("Tallest the model may be, cm (keeps it inside the narrow view)")
  maxHeightCm: number = 20.5;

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
  @hint("Where the Replay chip sits, cm in this model's frame")
  replayPos: vec2 = new vec2(-22.2, -4.0);
  @ui.group_end
  readonly onReplay = new Event<void>();

  private side: SceneObject | null = null;
  private front: SceneObject | null = null;
  private sideFigure: FigureParts | null = null;
  private frontFigure: FigureParts | null = null;
  private replayHost: SceneObject | null = null;
  private slowTag: Text | null = null;
  private plate: RoundedRectangle | null = null;
  private visible = false;
  private mode: "side" | "front" = "side";
  private res: SideResult | null = null;
  private swing: SwingResult | null = null;
  private s = 2.6;
  private shownDepth = 0;
  private shownOut = 1;
  private shownNeed = 0;
  // Animation: "fall" plays the timeline, "rise"/"move" interpolate, "swing" plays the pendulum.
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
    this.side = child(this.sceneObject, "Side");
    this.front = child(this.sceneObject, "Front");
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
    const span = 3.8 + Math.max(r.deck, r.required, r.feetDepth) + 0.6;
    this.s = Math.min(this.cmPerMetre, this.maxHeightCm / span);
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

  /** Front elevation for a swing hazard; plays the pendulum once. */
  showSwing(w: SwingResult): void {
    this.mode = "front";
    this.swing = w;
    const span = Math.max(w.anchorH + 0.6 + w.deck + 0.4, 4);
    this.s = Math.min(this.cmPerMetre, this.maxHeightCm / span);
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
    this.anim = "none";
    this.mode = "side";
    this.setVisible(false);
  }

  /** Plays the current animation again (the Replay chip). */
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
    for (let i = 0; i < this.sceneObject.getChildrenCount(); i++) {
      this.sceneObject.getChild(i).enabled = on;
    }
    this.applyMode();
  }

  isVisible(): boolean {
    return this.visible;
  }

  isFront(): boolean {
    return this.mode === "front";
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

  /** The stack labels as shown, top to bottom. */
  getStackLabels(): string[] {
    return this.stackTexts.filter((t) => t.getSceneObject().enabled).map((t) => t.text);
  }

  // ---- drawing helpers ----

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

  private setPlate(left: number, right: number, top: number, bottom: number): void {
    const obj = child(this.sceneObject, "ModelPlate");
    if (!this.plate) {
      this.plate = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      this.plate.cornerRadius = 1.4;
      this.plate.blendMode = 1;
      this.plate.backgroundColor = withAlpha(COLOR.plate, 0.55);
      this.plate.renderOrder = ORDER.hudPlate;
      this.plate.initialize();
      this.plate.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
    }
    this.plate.size = new vec2(right - left, top - bottom);
    obj.getTransform().setLocalPosition(new vec3((left + right) / 2, (top + bottom) / 2, -0.4));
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
    r.size = new vec2(8.5, 6.5);
    r.cornerRadius = 3.25;
    r.blendMode = 1;
    r.backgroundColor = withAlpha(COLOR.text, 0.16);
    r.border = true;
    r.borderSize = 0.25;
    r.borderColor = withAlpha(COLOR.text, 0.75);
    r.renderOrder = ORDER.hudPlate;
    r.initialize();
    r.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
    makeText(child(vis, "Label"), "Replay", { capCm: CAP.chipValue, align: "center" });
    const b = this.replayHost.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape: "Capsule", style: "Ghost" });
    b.size = new vec3(8.5, 6.5, 1);
    b.initialize();
    b.onTriggerUp.add(() => {
      this.replay();
      this.onReplay.invoke();
    });
    this.slowTag = makeText(child(this.sceneObject, "SlowMotionTag"), "slow motion", {
      capCm: CAP.chipCaption,
      color: withAlpha(COLOR.text, 0.7),
      align: "center",
    });
    this.slowTag
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(this.replayPos.x, this.replayPos.y + 4.4, 0.2));
    this.applyMode();
  }

  private applyMode(): void {
    if (this.side) this.side.enabled = this.visible && this.mode === "side";
    if (this.front) this.front.enabled = this.visible && this.mode === "front";
    if (this.replayHost) this.replayHost.enabled = this.visible;
    if (this.slowTag)
      this.slowTag.getSceneObject().enabled =
        this.visible && this.anim !== "none" && this.anim !== "rise";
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
    const floorR = 2.4;
    const top = Math.max(r.anchorH, 0) + 0.6;
    const bottom = -Math.max(D, r.required, r.feetDepth) - 0.9;
    this.setPlate(
      (deckL - 1.7) * this.s,
      this.stackOutM * this.s + 9.5,
      top * this.s,
      bottom * this.s - 0.6,
    );

    const slab = new LineMesh();
    slab.addQuad(this.m(deckL, 0), this.m(0, 0), this.m(0, -0.3), this.m(deckL, -0.3));
    this.mesh(P, "Slab", slab, "slab", withAlpha(COLOR.steel, 0.35), ORDER.hudLine);
    const topLine = new LineMesh();
    topLine.addSegment(this.m(deckL, 0), this.m(0, 0), 0.4);
    this.mesh(P, "SlabTop", topLine, "white", COLOR.text, ORDER.hudLine + 1);
    const steel = new LineMesh();
    steel.addSegment(this.m(0, -0.3), this.m(0, -D), 0.2);
    steel.addSegment(this.m(deckL, -D), this.m(floorR, -D), 0.5);
    for (let i = 0; i < 5; i++) {
      const x = deckL + 0.4 + i * ((floorR - deckL - 0.8) / 4);
      steel.addSegment(this.m(x, -D), this.m(x - 0.3, -D - 0.3), 0.2);
    }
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
    this.mesh(P, "Steel", steel, "steel", withAlpha(COLOR.steel, 0.75), ORDER.hudLine);
    const ring = new LineMesh();
    ring.addRing(this.m(0, r.anchorH), new vec3(0, 0, 1), 0.6, 0.22, 20);
    this.mesh(P, "AnchorRing", ring, "ice", COLOR.ice, ORDER.hudLine + 2);

    this.label(P, "deck", "Deck", this.m(deckL + 0.1, 0.55), "left");
    this.label(
      P,
      "floor",
      "Floor",
      this.m(deckL + 0.05, -D - 0.75),
      "left",
      withAlpha(COLOR.text, 0.8),
    );
    this.label(
      P,
      "drop",
      "Drop\n" + formatMetresDown(D),
      this.m(dx - 0.2, -D / 2),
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

    // Labels: segment labels beside the stack (kept 1.25 cm apart), then Need and the difference.
    const lx = x * this.s + 0.7;
    let lastY = 1e9;
    r.segments.forEach((seg, i) => {
      while (this.stackTexts.length <= i) {
        this.stackTexts.push(
          makeText(child(P, "Stack_" + this.stackTexts.length), "", {
            capCm: CAP.modelLabel * 0.92,
            align: "left",
          }),
        );
      }
      const t = this.stackTexts[i];
      t.text = seg.text;
      setTextColor(t, COLOR.text, 0.9);
      let ly = -mids[i] * this.s;
      if (ly > lastY - 1.25) ly = lastY - 1.25;
      lastY = ly;
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(lx, ly, 0.2));
      t.getSceneObject().enabled = true;
    });
    for (let i = r.segments.length; i < this.stackTexts.length; i++) {
      this.stackTexts[i].getSceneObject().enabled = false;
    }
    const needY = Math.min(lastY - 1.45, -r.required * this.s - 0.2);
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
    this.label(P, "diff", diff, new vec3(lx, needY - 1.4, 0), "left", diffColor);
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
    this.setPlate(
      -2.2 * this.s - 1,
      (w.nearFace + w.obstacleWidth + 0.6) * this.s + 6,
      (w.anchorH + 0.6) * this.s,
      -w.deck * this.s - 1.6,
    );
    const steel = new LineMesh();
    steel.addSegment(this.m(-2.2, 0), this.m(w.nearFace + w.obstacleWidth + 0.5, 0), 0.4);
    steel.addSegment(
      this.m(-0.9, w.anchorH + 0.12),
      this.m(w.nearFace + w.obstacleWidth + 0.3, w.anchorH + 0.12),
      0.5,
    );
    steel.addSegment(
      this.m(-2.2, -w.deck),
      this.m(w.nearFace + w.obstacleWidth + 0.5, -w.deck),
      0.3,
    );
    this.mesh(F, "Steel", steel, "steel", withAlpha(COLOR.steel, 0.75), ORDER.hudLine);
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
      w.label + " " + formatMetresDown(w.nearFace),
      this.m(w.nearFace + w.obstacleWidth + 0.15, w.anchorH * 0.55),
      "left",
      COLOR.amber,
    );
    this.label(F, "fdeck", "Deck", this.m(-2.1, 0.45), "left");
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
