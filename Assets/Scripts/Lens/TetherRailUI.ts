/**
 * TetherRailUI: the start console, the control rail, its option trays and the
 * status chip. A passive view.
 *
 * Owns, all in one plane (the control layer, low and within reach like a
 * tablet held at the waist):
 * (1) the start console, shown until both choices are made: one instruction for
 * the current step, that step's options in the rail's row, and the stand-in
 * site's honest label with the disclaimer (the name and what the tool is
 * stand in the world, TetherHeadline, from this view's words); each anchor option
 * carries a chevron towards its ring while that ring is out of view, brighter
 * and moving while the option is targeted; a targeted option is lit;
 * (2) the rail, in the same row once set-up is complete, so the controls never
 * move: four chips (Anchor, Rope, Drop below, and "?" for "How this is worked
 * out");
 * (3) the option tray, which REPLACES the rail row while open: the anchors
 * with "Start over" last, the ropes, or the drop controls (the Drop chip stays
 * at the left, filled, with "Done" at the right);
 * (4) the status chip above whatever is showing: "Clear: 0.41 m spare", or in
 * amber a compact warning or edge caution;
 * (5) the Replay pill above the right end of the row, when TetherMain says the
 * fall can be played again.
 * TetherMain hides the row and the console under the sources card and the edge
 * warning, and stands the whole plane down (faded out, colliders off) while
 * the wearer watches the fall below the edge.
 * Interaction is UI Kit Buttons (pinch only) on hosts created here; the
 * visible state is drawn with UI Kit RoundedRectangles and Text.
 * Emits: onAnchorPicked, onRopePicked, onMeasure, onDropStep, onSourcesToggle,
 * onReplay, onStartOver.
 * Setters: setSelection, setDropValue, setDropMessage, setSourcesOpen, setRopeRefused,
 * setStatus, setRowHidden, setStoodDown, setReplay.
 * Must not: hold domain state or make any decision; TetherMain owns state.
 *
 * Host names are the contract with the LEAF scenarios: AnchorChip, RopeChip,
 * DropChip, SourcesButton (the "?" chip), AnchorFootButton, AnchorPostButton,
 * AnchorBeamButton, AnchorDoneButton, StartOverButton, RopeLanyardButton,
 * RopeLifelineButton, RopeDoneButton, DropMinusButton, MeasureButton,
 * DropPlusButton, DropDoneButton, ReplayButton.
 *
 * Layout is in "cm at 90 cm" in this plane (+X right, +Y up): the plane is
 * scaled by its tag-along, so these are angles. One unit is about 0.69 cm at
 * the 62 cm reach distance.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { ANCHOR_NAMES, CONNECTOR_NAMES, Connector, DemoAnchor } from "../Core/index";
import {
  CAP,
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  PLATE_BORDER,
  PLATE_BORDER_SIZE,
  PLATE_FILL,
  asInterface,
  child,
  flatMaterial,
  hideButtonBacking,
  makeText,
  pinchOnly,
  setTextColor,
  withAlpha,
} from "./TetherTheme";
import { showMesh } from "./TetherGeom";
import { LayerFader } from "./TetherFade";
import {
  OptionGlyph,
  chevronGlyph,
  optionGlyph,
  pencilGlyph,
  replayGlyph,
} from "./TetherRailGlyphs";
import { Hint } from "./TetherScreenLayout";

type ChipKey = "ANCHOR" | "ROPE" | "DROP" | "SOURCES";
type RowKey = "ANCHOR" | "ROPE" | "DROP";
type StepKey = "ANCHOR" | "ROPE";

interface Control {
  host: SceneObject;
  plate: RoundedRectangle;
  texts: Text[];
  glyph: SceneObject | null;
  glyphMat: Material | null;
  glyphKind: OptionGlyph | null;
  width: number;
  hovered: boolean;
  scale: number;
}

/** A rectangle in this plane, local units. */
export interface RailRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const ANCHORS: DemoAnchor[] = ["FOOT", "POST", "BEAM"];
const ROPES: Connector[] = ["LANYARD", "LIFELINE"];
const ANCHOR_HOSTS: { [K in DemoAnchor]: string } = {
  FOOT: "AnchorFootButton",
  POST: "AnchorPostButton",
  BEAM: "AnchorBeamButton",
};
const ROPE_HOSTS: { [K in Connector]: string } = {
  LANYARD: "RopeLanyardButton",
  LIFELINE: "RopeLifelineButton",
};
const ANCHOR_GLYPHS: { [K in DemoAnchor]: OptionGlyph } = {
  FOOT: "ground-ring",
  POST: "post-ring",
  BEAM: "beam-ring",
};
/** The chevron's turn (degrees) for each way a ring can lie, from pointing up. */
const HINT_TURN: { [K in Hint]: number } = { view: 0, up: 0, down: 180, left: 90, right: -90 };
const ROPE_GLYPHS: { [K in Connector]: OptionGlyph } = { LANYARD: "zigzag", LIFELINE: "reel" };

/** The console's instruction for each set-up step. */
const STEP_LINES: { [K in StepKey]: string } = {
  ANCHOR: "Step 1 of 2: Pinch the anchor you will use.",
  ROPE: "Step 2 of 2: Pinch the rope you will use.",
};
const DROP_HINT = "Look at the floor below, then pinch Measure";

/** Option label cap height (0.57 degrees at 90 cm) and the longest line an option label may have. */
const OPTION_CAP = 0.9;
const OPTION_LINE_CHARS = 12;
/** Console text cap heights: the instruction and the foot line. */
const CONSOLE_CAP = 1.05;
const FOOT_CAP = 0.8;
/** Chip widths: wide enough for "At your feet" and "Retractable" / "lifeline". */
const CHIP_WIDTH: { [K in ChipKey]: number } = {
  ANCHOR: 10.6,
  ROPE: 10.6,
  DROP: 9.6,
  SOURCES: 6.5,
};
/** Outline width of a control (a chip's ring, an option, an action pill). */
const CONTROL_BORDER = 0.25;
/** Gap between controls in a row, and the plate's margin around a row. */
const GAP = 0.6;
/** Extra room before "Start over" in the Anchor tray, where its dividing rule stands. */
const START_OVER_SPLIT = 1.2;
const ROW_MARGIN = 0.6;
/** The status chip and the drop hint: their height, and their centre above the top of what is showing. */
const STATUS_HEIGHT = 2.6;
const STATUS_RISE = 2.0;
/** The Replay pill's height and icon, local units, and its centre above the top of the row. */
const REPLAY_ICON = 2.8;
const REPLAY_RISE = 3.0;
/** Replay's least pinch width, local units (6 cm at the 62 cm reach distance). */
const REPLAY_TARGET = 9;
/** Seconds the whole plane takes to stand down, or to come back. */
const FADE_SECONDS = 0.2;

/** Breaks a label into lines of at most `max` characters, at spaces and after hyphens. */
function wrapLabel(label: string, max: number): string {
  const lines: string[] = [];
  let line = "";
  // Break points: before each space and after each hyphen.
  for (const part of label.replace(/-/g, "-\t").replace(/ /g, "\t ").split("\t")) {
    if (line.length > 0 && (line + part).length > max) {
      lines.push(line);
      line = part.trim();
    } else {
      line += part;
    }
  }
  lines.push(line);
  return lines.join("\n");
}

function textWidth(text: string, cap: number): number {
  const longest = text.split("\n").reduce((m, l) => Math.max(m, l.length), 0);
  return longest * cap * CHAR_WIDTH_PER_CAP;
}

@component
export class TetherRailUI extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherRailUI – start console, rail, option trays, status chip</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material for the small glyphs")
  flatMaterialAsset: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Words")
  @input
  @hint("The name, in the world over the roof edge at the start")
  productName: string = "T.E.T.H.E.R.";

  @input
  @hint("Under it: what the tool is, in plain words")
  purposeText: string = "Fall clearance check";

  @input
  @hint("Small disclaimer on the console")
  disclaimerText: string = "Planning aid. Not a certified safety device.";

  @input
  @hint("Said before the disclaimer: what the roof and its anchors are")
  standInText: string = "Stand-in site";
  @ui.group_end
  @ui.separator
  @ui.group_start("Layout")
  @input
  @widget(new SliderWidget(-25, 0, 0.5))
  @hint("Rail row centre in the rail plane, cm (TetherFollow places this row)")
  railY: number = -13;

  @input
  @widget(new SliderWidget(6, 12, 0.5))
  @hint("Row height, local units (6.5 is 4.5 cm at the 62 cm reach distance)")
  targetHeightCm: number = 6.5;

  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Seconds an open option tray stays open without hover")
  autoCloseSeconds: number = 4;
  @ui.group_end
  readonly onAnchorPicked = new Event<DemoAnchor>();
  readonly onRopePicked = new Event<Connector>();
  readonly onMeasure = new Event<void>();
  readonly onDropStep = new Event<number>();
  readonly onSourcesToggle = new Event<void>();
  readonly onReplay = new Event<void>();
  readonly onStartOver = new Event<void>();

  private controls: Map<string, Control> = new Map();
  private rows: { [K in RowKey]: SceneObject | null } = { ANCHOR: null, ROPE: null, DROP: null };
  private rowWidth: { [K in RowKey]: number } = { ANCHOR: 0, ROPE: 0, DROP: 0 };
  private rowPlate: { [K in RowKey]: RoundedRectangle | null } = {
    ANCHOR: null,
    ROPE: null,
    DROP: null,
  };
  private chipValue: Map<ChipKey, Text> = new Map();
  /** The pencil on each editable chip (Anchor, Rope, Drop below). */
  private editGlyphs = new Map<RowKey, { obj: SceneObject; mat: Material }>();
  /** The thin rule that sets "Start over" apart from the anchor choices. */
  private startOverDivider: SceneObject | null = null;
  private console: SceneObject | null = null;
  private consoleRect: RailRect = { left: 0, right: 0, top: 0, bottom: 0 };
  private stepText: Text | null = null;
  private dropHint: Text | null = null;
  private status: SceneObject | null = null;
  private statusText: Text | null = null;
  private statusPlate: RoundedRectangle | null = null;
  private railPlate: RoundedRectangle | null = null;
  private replayHost: SceneObject | null = null;
  private replayOn = false;
  private rowHidden = false;
  private dropChipHomeX = 0;
  private dropChipTrayX = 0;
  private railHalf = 0;
  private statusWidth = 0;
  private anchor: DemoAnchor | null = null;
  private rope: Connector | null = null;
  private dropValue = "3.00 m";
  private dropMessage: string | null = null;
  private sourcesOpen = false;
  private ropeRefused = false;
  private statusLine: string | null = null;
  private statusColor: vec4 = COLOR.mint;
  private open: RowKey | null = null;
  private idle = 0;
  private ready = false;
  /** Everything this view draws hangs under one object, so it can be faded as one. */
  private layer: SceneObject | null = null;
  private ringHints = new Map<DemoAnchor, { obj: SceneObject; mat: Material; hint: Hint }>();
  private bob = 0;
  private readonly litChoices = new Set<string>();
  private readonly fader = new LayerFader();
  private stoodDown = false;
  private shade = 1;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  // ---- public surface ----

  setSelection(anchor: DemoAnchor | null, rope: Connector | null): void {
    const changed = anchor !== this.anchor || rope !== this.rope;
    this.anchor = anchor;
    this.rope = rope;
    // A pick folds its tray; with nothing picked (start over) every tray folds.
    if ((changed && (this.open === "ANCHOR" || this.open === "ROPE")) || (!anchor && !rope)) {
      this.open = null;
    }
    this.refresh();
  }

  /** The drop value, for example "3.00 m". */
  setDropValue(value: string): void {
    this.dropValue = value;
    this.refresh();
  }

  /** A short message shown instead of the drop hint (for example after a missed Measure), or null. */
  setDropMessage(message: string | null): void {
    this.dropMessage = message;
    this.refresh();
  }

  /** Sources open or closed: while open, the row, trays and the status chip are hidden. */
  setSourcesOpen(open: boolean): void {
    this.sourcesOpen = open;
    this.refresh();
  }

  /** Marks the Rope chip amber when the anchor and rope cannot be used together. */
  setRopeRefused(refused: boolean): void {
    this.ropeRefused = refused;
    this.refresh();
  }

  /** The status chip above the rail ("Clear: 0.41 m spare"), or null to hide it. */
  setStatus(line: string | null, color: vec4 = COLOR.mint): void {
    if (line === this.statusLine && color === this.statusColor) {
      return;
    }
    this.statusLine = line;
    this.statusColor = color;
    this.refreshStatus();
  }

  /** "Drop below: 3.00 m" (what the Drop chip stands for now). */
  getDropReadout(): string {
    return "Drop below: " + this.dropValue;
  }

  /** The open tray, or during set-up the step the console is asking for. */
  getOpenChip(): string {
    if (this.open !== null) {
      return this.open;
    }
    const step = this.setupStep();
    return step === null ? "" : step;
  }

  /** True while the start console is on show. */
  isConsoleShowing(): boolean {
    return this.console !== null && this.console.isEnabledInHierarchy;
  }

  /** DEBUG staging: opens a tray as a pinch on its chip would (captures only). */
  debugOpen(key: RowKey): void {
    this.open = key;
    this.refresh();
  }

  /** DEBUG staging: closes the open tray as its Done button would. */
  debugClose(): void {
    this.closeTray();
  }

  /**
   * Hides the console or the rail row (and any tray) while something covers
   * it: the sources card (it has its own controls) or the edge warning. The
   * status chip can still show alone.
   */
  setRowHidden(hidden: boolean): void {
    if (hidden === this.rowHidden) {
      return;
    }
    this.rowHidden = hidden;
    this.refresh();
  }

  /**
   * Fades the whole plane out (console, rail, tray, status chip, Replay) and
   * switches its colliders off, or brings it back as it was.
   */
  setStoodDown(on: boolean): void {
    if (on === this.stoodDown) {
      return;
    }
    this.stoodDown = on;
    if (on) {
      this.controls.forEach((c) => (c.hovered = false));
    }
    this.applyShade();
  }

  /** True while the plane is stood down (fading out or gone). */
  isStoodDown(): boolean {
    return this.stoodDown;
  }

  /** Opacity of the whole plane now: 1 shown, 0 faded out. */
  getOpacity(): number {
    return this.shade;
  }

  /** The object everything in this plane is drawn under (it fades with the plane). */
  getLayer(): SceneObject {
    if (!this.layer) {
      this.layer = child(this.sceneObject, "RailLayer");
    }
    return this.layer;
  }

  /** True while the rail row (or a tray in its place) is on show. */
  isRowShowing(): boolean {
    return this.ready && this.isComplete() && !this.rowHidden && !this.sourcesOpen;
  }

  /**
   * While Measure is aimed at the floor the steppers step aside, so the tray
   * shows only Measure and Done.
   */
  setAiming(aiming: boolean): void {
    for (const name of ["DropMinusButton", "DropPlusButton"]) {
      const c = this.controls.get(name);
      if (c && c.host.enabled === aiming) {
        c.host.enabled = !aiming;
      }
    }
  }

  /** Shows or hides the Replay pill above the right end of the row. */
  setReplay(visible: boolean): void {
    this.replayOn = visible;
    this.refreshReplay();
  }

  /** Where the Measure ray starts: just below the tray, under the Measure button (world), or null. */
  getMeasureRayStart(): vec3 | null {
    const c = this.controls.get("MeasureButton");
    if (!c || !c.host.isEnabledInHierarchy) {
      return null;
    }
    const below = new vec3(0, -this.targetHeightCm / 2 - ROW_MARGIN - 1.5, 0);
    return c.host.getTransform().getWorldTransform().multiplyPoint(below);
  }

  isReplayShowing(): boolean {
    return this.replayHost !== null && this.replayHost.isEnabledInHierarchy;
  }

  /** The Replay pill as a rectangle in this plane, local units, or null when not on show. */
  getReplayRect(): RailRect | null {
    if (!this.isReplayShowing()) {
      return null;
    }
    const at = this.replayHost!.getTransform().getLocalPosition();
    const half = this.replayWidth() / 2;
    return {
      left: at.x - half,
      right: at.x + half,
      top: at.y + REPLAY_ICON / 2,
      bottom: at.y - REPLAY_ICON / 2,
    };
  }

  private replayWidth(): number {
    return REPLAY_ICON + textWidth("Replay", CAP.chipValue) + 0.6;
  }

  /** Names of the controls on show now (for the review table and tests). */
  getVisibleControls(): string[] {
    const out: string[] = [];
    this.controls.forEach((c, name) => {
      if (c.host.isEnabledInHierarchy) {
        out.push(name);
      }
    });
    return out;
  }

  /** Says which way each anchor's ring lies from the view ("view": in it, no chevron). */
  setRingHint(anchor: DemoAnchor, hint: Hint): void {
    const c = this.controls.get(ANCHOR_HOSTS[anchor]);
    if (!c || !this.flatMaterialAsset) {
      return;
    }
    let h = this.ringHints.get(anchor);
    if (!h) {
      const obj = child(c.host, "RingHint");
      const mat = flatMaterial(this.flatMaterialAsset, COLOR.ice, true);
      showMesh(obj, chevronGlyph(), mat).setRenderOrder(ORDER.hudText);
      h = { obj, mat, hint: "view" };
      obj.enabled = false;
      this.ringHints.set(anchor, h);
    }
    if (h.hint !== hint) {
      h.hint = hint;
      this.placeHint(anchor);
    }
  }

  /** The way an anchor's chevron points ("view": no chevron). */
  getRingHint(anchor: DemoAnchor): string {
    const h = this.ringHints.get(anchor);
    return h ? h.hint : "view";
  }

  /** DEBUG staging: holds a choice as targeted, or none (the preview has no hands). */
  debugHover(choice: DemoAnchor | Connector | null): void {
    const was = this.heldHover ? this.controls.get(this.heldHover) : null;
    if (was) was.hovered = false;
    this.heldHover =
      choice === null
        ? null
        : ((ANCHOR_HOSTS as { [k: string]: string })[choice] ??
          (ROPE_HOSTS as { [k: string]: string })[choice]);
  }

  private heldHover: string | null = null;

  /** The anchor whose button the wearer is hovering or targeting now, or null. */
  getHoveredAnchor(): DemoAnchor | null {
    for (const a of ANCHORS) {
      const c = this.controls.get(ANCHOR_HOSTS[a]);
      if (c && c.hovered && c.host.isEnabledInHierarchy) {
        return a;
      }
    }
    return null;
  }

  /** True while an option tray is open in place of the rail row. */
  isTrayOpen(): boolean {
    return this.open !== null;
  }

  getStatusLine(): string {
    return this.statusLine === null ? "" : this.statusLine;
  }

  /** True while the status chip is on show. */
  isStatusShowing(): boolean {
    return this.status !== null && this.status.enabled && !this.isGone();
  }

  /** Bottom of the status chip in this plane, local units (the tag-along can keep a caution in view). */
  getStatusBottomY(): number {
    return this.statusY() - STATUS_HEIGHT / 2;
  }

  /**
   * Everything showing in this plane as one rectangle (the console, the row or
   * a tray, with the status chip or drop hint above), or null when nothing is.
   */
  getShownRect(): RailRect | null {
    if (this.isGone()) {
      return null;
    }
    const base = this.baseRect();
    if (!base) {
      return this.isStatusShowing() ? this.statusRect() : null;
    }
    let top = base.top;
    if (this.isStatusShowing() || this.open === "DROP") top += STATUS_RISE + STATUS_HEIGHT / 2;
    const replay = this.getReplayRect();
    if (replay) top = Math.max(top, replay.top);
    return { ...base, top };
  }

  /** Bottom of what is showing in this plane, local units (the row's own bottom when nothing is). */
  getBottomY(): number {
    const shown = this.getShownRect();
    return shown ? shown.bottom : this.rowRect(this.railHalf).bottom;
  }

  /** Top of what is showing in this plane, local units (the row's own top when nothing is). */
  getTopY(): number {
    const shown = this.getShownRect();
    return shown ? shown.top : this.rowRect(this.railHalf).top;
  }

  // ---- build ----

  private isComplete(): boolean {
    return this.anchor !== null && this.rope !== null;
  }

  private setupStep(): StepKey | null {
    return this.anchor === null ? "ANCHOR" : this.rope === null ? "ROPE" : null;
  }

  private build(): void {
    this.buildOptionRows();
    this.buildConsole();
    this.buildRail();
    this.buildDropTray();
    this.buildStatus();
    this.buildReplay();
    this.ready = true;
    this.refresh();
  }

  /** A row's rectangle for a half width: the controls and the plate's margin around them. */
  private rowRect(half: number): RailRect {
    const h = this.targetHeightCm / 2 + ROW_MARGIN;
    return {
      left: -half - ROW_MARGIN,
      right: half + ROW_MARGIN,
      top: this.railY + h,
      bottom: this.railY - h,
    };
  }

  /** The console, the tray or the rail row now showing (without the chip above), or null. */
  private baseRect(): RailRect | null {
    if (this.isConsoleShowing()) {
      return this.consoleRect;
    }
    if (!this.isRowShowing()) {
      return null;
    }
    return this.rowRect(this.open !== null ? this.rowWidth[this.open] / 2 : this.railHalf);
  }

  /** Centre height of the status chip: above the console, or above the row. */
  private statusY(): number {
    const base = this.baseRect();
    return (base ? base.top : this.rowRect(this.railHalf).top) + STATUS_RISE;
  }

  private statusRect(): RailRect {
    const left = this.statusLeft();
    const y = this.statusY();
    return {
      left,
      right: left + this.statusWidth,
      top: y + STATUS_HEIGHT / 2,
      bottom: y - STATUS_HEIGHT / 2,
    };
  }

  private statusLeft(): number {
    const base = this.baseRect();
    return base ? base.left : -this.railHalf - ROW_MARGIN;
  }

  /**
   * The start console: the step's instruction above the row the options sit in,
   * and the stand-in label with the disclaimer below it, on one plate. The
   * options themselves are the anchor and rope rows, which later open as trays
   * in the same place.
   */
  private buildConsole(): void {
    const h = this.targetHeightCm;
    const footer = this.standInText + " · " + this.disclaimerText;
    const half =
      Math.max(
        this.rowWidth.ANCHOR,
        this.rowWidth.ROPE,
        textWidth(STEP_LINES.ANCHOR, CONSOLE_CAP),
        textWidth(footer, FOOT_CAP),
      ) /
        2 +
      1.2;
    const top = this.railY + h / 2 + 4.3;
    const bottom = this.railY - h / 2 - 3.5;
    this.consoleRect = { left: -half, right: half, top, bottom };
    this.console = child(this.getLayer(), "StartConsole");
    this.plate(
      this.console,
      "ConsolePlate",
      new vec2(half * 2, top - bottom),
      new vec3(0, (top + bottom) / 2, -0.3),
      1.6,
    );
    const line = (name: string, text: string, cap: number, y: number, color: vec4): Text => {
      const t = makeText(child(this.console!, name), text, { capCm: cap, align: "center", color });
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(0, y, 0));
      return t;
    };
    this.stepText = line("ConsoleStep", "", CONSOLE_CAP, this.railY + h / 2 + 2.15, COLOR.ice);
    line(
      "ConsoleDisclaimer",
      footer,
      FOOT_CAP,
      this.railY - h / 2 - 2.35,
      withAlpha(COLOR.text, 0.85),
    );
  }

  /** Puts an anchor's chevron on the side of its button that its ring lies towards. */
  private placeHint(anchor: DemoAnchor): void {
    const h = this.ringHints.get(anchor)!;
    const c = this.controls.get(ANCHOR_HOSTS[anchor])!;
    h.obj.enabled = h.hint !== "view";
    if (h.hint === "view") {
      return;
    }
    const edge = this.targetHeightCm / 2 + 0.55;
    const y = h.hint === "up" ? edge : -edge;
    const t = h.obj.getTransform();
    t.setLocalPosition(new vec3(0, y, 0.3));
    t.setLocalRotation(quat.angleAxis((HINT_TURN[h.hint] * Math.PI) / 180, new vec3(0, 0, 1)));
    // A chevron to a side is taller than one up or down: drawn smaller, it clears the foot line.
    const side = h.hint === "left" || h.hint === "right";
    const k = c.hovered ? 1.4 : side ? 0.78 : 1;
    t.setLocalScale(new vec3(k, k, 1));
  }

  /** The chevron of a targeted option grows and moves the way it points. */
  private animateHints(): void {
    this.bob += getDeltaTime();
    this.ringHints.forEach((h, anchor) => {
      if (h.hint === "view") {
        return;
      }
      const c = this.controls.get(ANCHOR_HOSTS[anchor])!;
      this.placeHint(anchor);
      if (c.hovered) {
        const t = h.obj.getTransform();
        const way = t.getLocalRotation().multiplyVec3(new vec3(0, 1, 0));
        const lift = 0.25 * (1 + Math.sin(this.bob * 7));
        t.setLocalPosition(t.getLocalPosition().add(way.uniformScale(lift)));
      }
    });
  }

  /** The rail: four chips in one row. */
  private buildRail(): void {
    const keys: ChipKey[] = ["ANCHOR", "ROPE", "DROP", "SOURCES"];
    const total = keys.reduce((a, k) => a + CHIP_WIDTH[k], 0) + GAP * (keys.length - 1);
    this.railHalf = total / 2;
    const r = this.rowRect(this.railHalf);
    this.railPlate = this.plate(
      this.getLayer(),
      "RailPlate",
      new vec2(r.right - r.left, r.top - r.bottom),
      new vec3(0, this.railY, -0.3),
      1.6,
    );
    const names: { [K in ChipKey]: string } = {
      ANCHOR: "AnchorChip",
      ROPE: "RopeChip",
      DROP: "DropChip",
      SOURCES: "SourcesButton",
    };
    const captions: { [K in ChipKey]: string } = {
      ANCHOR: "Anchor",
      ROPE: "Rope",
      DROP: "Drop below",
      SOURCES: "",
    };
    let x = -total / 2;
    for (const k of keys) {
      this.makeChip(names[k], k, captions[k], x + CHIP_WIDTH[k] / 2);
      x += CHIP_WIDTH[k] + GAP;
    }
    this.dropChipHomeX = this.controls.get("DropChip")!.host.getTransform().getLocalPosition().x;
  }

  /** The status chip: a pill sized to its line, above the left end of whatever is showing. */
  private buildStatus(): void {
    this.status = child(this.getLayer(), "StatusChip");
    this.statusPlate = this.plate(
      this.status,
      "StatusPlate",
      new vec2(14, STATUS_HEIGHT),
      vec3.zero(),
      STATUS_HEIGHT / 2,
    );
    this.statusText = makeText(child(this.status, "StatusText"), "", {
      capCm: 0.95,
      align: "left",
      color: COLOR.mint,
    });
    this.statusText
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0.9, 0, 0));
  }

  /** The anchor row (with "Start over" last, once set-up is complete) and the rope row. */
  private buildOptionRows(): void {
    const anchorW = Math.max(...ANCHORS.map((a) => this.optionWidth(ANCHOR_NAMES[a])));
    this.rows.ANCHOR = this.makeRow("ANCHOR", "AnchorOptions");
    for (const a of ANCHORS) {
      this.makeChoice(
        this.rows.ANCHOR,
        ANCHOR_HOSTS[a],
        ANCHOR_NAMES[a],
        anchorW,
        ANCHOR_GLYPHS[a],
        () => this.onAnchorPicked.invoke(a),
      );
    }
    // As a tray, "Done" and "Start over" share one column after a rule (Done on top), so the
    // tray stays as wide as before.
    const half = (this.targetHeightCm - GAP) / 2;
    this.makeAction(
      this.rows.ANCHOR,
      "AnchorDoneButton",
      "Done",
      7.8,
      () => this.closeTray(),
      true,
      half,
    );
    this.makeAction(
      this.rows.ANCHOR,
      "StartOverButton",
      "Start over",
      7.8,
      () => this.onStartOver.invoke(),
      false,
      half,
    );
    // "Start over" is not a choice: a neutral outline, no fill, behind a thin rule.
    const startOver = this.controls.get("StartOverButton")!;
    startOver.plate.borderColor = withAlpha(COLOR.text, 0.8);
    startOver.plate.backgroundColor = withAlpha(COLOR.text, 0);
    this.startOverDivider = child(this.rows.ANCHOR, "StartOverDivider");
    this.rounded(
      this.startOverDivider,
      new vec2(0.16, this.targetHeightCm * 0.7),
      0.08,
      withAlpha(COLOR.steel, 0.85),
      withAlpha(COLOR.steel, 0.85),
      0,
      1,
    );
    const ropeW = Math.max(...ROPES.map((r) => this.optionWidth(CONNECTOR_NAMES[r])));
    this.rows.ROPE = this.makeRow("ROPE", "RopeOptions");
    for (const r of ROPES) {
      this.makeChoice(
        this.rows.ROPE,
        ROPE_HOSTS[r],
        CONNECTOR_NAMES[r],
        ropeW,
        ROPE_GLYPHS[r],
        () => this.onRopePicked.invoke(r),
      );
    }
    this.makeAction(this.rows.ROPE, "RopeDoneButton", "Done", 7.4, () => this.closeTray(), true);
    this.arrangeOptionRows(false);
  }

  /** The Drop tray: its own chip at the left (filled while open), minus, Measure, plus, Done. */
  private buildDropTray(): void {
    const row = this.makeRow("DROP", "DropOptions");
    this.rows.DROP = row;
    this.makeAction(row, "DropMinusButton", "− 0.1 m", 8.2, () => this.onDropStep.invoke(-1));
    this.makeAction(row, "MeasureButton", "Measure", 9.4, () => this.onMeasure.invoke(), true);
    this.makeAction(row, "DropPlusButton", "+ 0.1 m", 8.2, () => this.onDropStep.invoke(1));
    this.makeAction(row, "DropDoneButton", "Done", 7.4, () => this.closeTray(), true);
    const lead = CHIP_WIDTH.DROP + GAP;
    this.arrange(
      "DROP",
      ["DropMinusButton", "MeasureButton", "DropPlusButton", "DropDoneButton"],
      lead,
    );
    this.dropChipTrayX = -this.rowWidth.DROP / 2 + CHIP_WIDTH.DROP / 2;
    // The hint sits above the tray, where the status chip is (hidden while a tray is open).
    const hintHost = child(row, "DropHint");
    hintHost
      .getTransform()
      .setLocalPosition(new vec3(0, this.targetHeightCm / 2 + ROW_MARGIN + STATUS_RISE, 0));
    this.plate(
      hintHost,
      "DropHintPlate",
      new vec2(33, STATUS_HEIGHT),
      new vec3(0, 0, -0.3),
      STATUS_HEIGHT / 2,
    );
    this.dropHint = makeText(child(hintHost, "DropHintText"), DROP_HINT, {
      capCm: 0.9,
      color: withAlpha(COLOR.text, 0.8),
      align: "center",
    });
  }

  /**
   * Replay: one labelled pill, "Replay" and a circular arrow, above the right
   * end of the row. Its pinch target is larger than its drawing.
   */
  private buildReplay(): void {
    this.replayHost = child(this.getLayer(), "ReplayButton");
    const visual = child(this.replayHost, "Visual");
    const muted = withAlpha(COLOR.text, 0.9);
    const width = this.replayWidth();
    const pill = this.outline(
      visual,
      "Pill",
      new vec2(width, REPLAY_ICON),
      REPLAY_ICON / 2,
      PLATE_FILL,
      withAlpha(COLOR.text, 0.65),
    );
    makeText(child(visual, "Label"), "Replay", {
      capCm: CAP.chipValue,
      align: "right",
      color: muted,
    })
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(width / 2 - REPLAY_ICON, 0, 0.1));
    if (this.flatMaterialAsset) {
      const icon = child(visual, "Icon");
      icon.getTransform().setLocalPosition(new vec3(width / 2 - REPLAY_ICON / 2, 0, 0));
      showMesh(
        icon,
        replayGlyph(REPLAY_ICON),
        flatMaterial(this.flatMaterialAsset, muted, true),
      ).setRenderOrder(ORDER.hudText);
    }
    const row = this.rowRect(this.railHalf);
    this.replayHost
      .getTransform()
      .setLocalPosition(new vec3(row.right - width / 2 - 0.2, row.top + REPLAY_RISE, 0.6));
    const target = Math.max(REPLAY_TARGET, width);
    const c = this.register("ReplayButton", this.replayHost, pill, [], target);
    this.button(c, this.targetHeightCm, () => this.onReplay.invoke());
    this.replayHost.enabled = false;
  }

  /** Width of one option with its glyph and a label of at most two lines, local units. */
  private optionWidth(label: string): number {
    return textWidth(wrapLabel(label, OPTION_LINE_CHARS), OPTION_CAP) + 4.2;
  }

  /** A row of options in the rail's place, with its own tray plate (sized by `arrange`). */
  private makeRow(key: RowKey, name: string): SceneObject {
    const row = child(this.getLayer(), name);
    row.getTransform().setLocalPosition(new vec3(0, this.railY, 0));
    this.rowPlate[key] = this.plate(row, "TrayPlate", new vec2(1, 1), new vec3(0, 0, -0.3), 1.6);
    return row;
  }

  /**
   * Lays the named controls of a row out left to right, centred on x = 0 (after
   * `lead` units kept free at the left), and sizes the tray plate to them.
   */
  private arrange(
    key: RowKey,
    names: string[],
    lead: number = 0,
    splitBeforeLast: number = 0,
  ): void {
    const items = names.map((n) => this.controls.get(n)!);
    const total =
      lead + splitBeforeLast + items.reduce((a, c) => a + c.width, 0) + GAP * (items.length - 1);
    let x = -total / 2 + lead;
    items.forEach((c, i) => {
      if (i === items.length - 1) {
        x += splitBeforeLast;
      }
      c.host.getTransform().setLocalPosition(new vec3(x + c.width / 2, 0, 0));
      x += c.width + GAP;
    });
    this.rowWidth[key] = total;
    const plate = this.rowPlate[key];
    if (plate) {
      plate.size = new vec2(total + ROW_MARGIN * 2, this.targetHeightCm + ROW_MARGIN * 2);
    }
  }

  /**
   * The anchor and rope rows: during set-up just the options (on the console);
   * as trays, Done after the options, and on the anchor row "Start over" last.
   */
  private arrangeOptionRows(asTrays: boolean): void {
    for (const name of ["AnchorDoneButton", "RopeDoneButton", "StartOverButton"]) {
      const c = this.controls.get(name);
      if (c && c.host.enabled !== asTrays) {
        c.host.enabled = asTrays;
      }
    }
    const anchors = ANCHORS.map((a) => ANCHOR_HOSTS[a]);
    const ropes = ROPES.map((r) => ROPE_HOSTS[r]);
    const startOver = this.controls.get("StartOverButton");
    if (!asTrays || !startOver) {
      this.arrange("ANCHOR", anchors);
      this.arrange("ROPE", ropes);
      if (this.startOverDivider) this.startOverDivider.enabled = false;
      return;
    }
    this.arrange("ROPE", ropes.concat("RopeDoneButton"));
    this.arrange("ANCHOR", anchors.concat("StartOverButton"), 0, START_OVER_SPLIT);
    const done = this.controls.get("AnchorDoneButton");
    const column = startOver.host.getTransform().getLocalPosition();
    const lift = (this.targetHeightCm + GAP) / 4;
    startOver.host.getTransform().setLocalPosition(new vec3(column.x, -lift, 0));
    if (done) {
      done.host.getTransform().setLocalPosition(new vec3(column.x, lift, 0));
    }
    if (this.startOverDivider) {
      const left = startOver.host.getTransform().getLocalPosition().x - startOver.width / 2;
      this.startOverDivider.enabled = true;
      this.startOverDivider
        .getTransform()
        .setLocalPosition(new vec3(left - (GAP + START_OVER_SPLIT) / 2, 0, 0));
    }
  }

  /** An unfilled backing plate with its thin border, behind a row or a line of text. */
  private plate(
    parent: SceneObject,
    name: string,
    size: vec2,
    pos: vec3,
    radius: number,
  ): RoundedRectangle {
    const o = child(parent, name);
    o.getTransform().setLocalPosition(pos);
    return this.rounded(o, size, radius, PLATE_FILL, PLATE_BORDER, PLATE_BORDER_SIZE, 0);
  }

  /** A control's own outline (ring or pill), drawn just above the plate it sits on. */
  private outline(
    visual: SceneObject,
    name: string,
    size: vec2,
    radius: number,
    fill: vec4,
    border: vec4,
  ): RoundedRectangle {
    return this.rounded(child(visual, name), size, radius, fill, border, CONTROL_BORDER, 1);
  }

  private rounded(
    o: SceneObject,
    size: vec2,
    radius: number,
    fill: vec4,
    border: vec4,
    borderSize: number,
    layer: number,
  ): RoundedRectangle {
    const r = o.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    r.size = size;
    r.cornerRadius = radius;
    r.blendMode = 1;
    r.backgroundColor = fill;
    r.border = true;
    r.borderSize = borderSize;
    r.borderColor = border;
    r.initialize();
    asInterface(r, ORDER.hudPlate + layer);
    return r;
  }

  private register(
    name: string,
    host: SceneObject,
    plate: RoundedRectangle,
    texts: Text[],
    width: number,
  ): Control {
    const c: Control = {
      host,
      plate,
      texts,
      glyph: null,
      glyphMat: null,
      glyphKind: null,
      width,
      hovered: false,
      scale: 1,
    };
    this.controls.set(name, c);
    return c;
  }

  /** A pinch-only UI Kit button on the control's host, `c.width` wide. */
  private button(c: Control, height: number, onPress: () => void): void {
    const b = c.host.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape: "Rectangle", style: "Ghost" });
    b.size = new vec3(c.width, height, 1);
    b.initialize();
    pinchOnly(b);
    hideButtonBacking(b);
    b.onHoverEnter.add(() => {
      c.hovered = true;
      this.idle = 0;
    });
    b.onHoverExit.add(() => {
      c.hovered = false;
    });
    b.onTriggerDown.add(() => {
      c.scale = 0.95;
    });
    b.onTriggerUp.add(() => {
      c.scale = 1;
      this.idle = 0;
      onPress();
    });
  }

  /** A rail chip: a caption over a value, or for the sources chip a single "?". */
  private makeChip(name: string, key: ChipKey, caption: string, x: number): void {
    const w = CHIP_WIDTH[key];
    const h = this.targetHeightCm;
    const host = child(this.getLayer(), name);
    host.getTransform().setLocalPosition(new vec3(x, this.railY, 0));
    const visual = child(host, "Visual");
    const plate = this.outline(
      visual,
      "Ring",
      new vec2(w, h),
      1.2,
      withAlpha(COLOR.ice, 0),
      withAlpha(COLOR.ice, 0.5),
    );
    const texts: Text[] = [];
    const captioned = caption.length > 0;
    if (captioned) {
      const cap = makeText(child(visual, "Caption"), caption, {
        capCm: CAP.chipCaption,
        color: withAlpha(COLOR.text, 0.7),
        align: "left",
      });
      cap
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(-w / 2 + 0.8, h / 2 - 1.7, 0.2));
      texts.push(cap);
    }
    const value = makeText(child(visual, "Value"), captioned ? "" : "?", {
      capCm: captioned ? CAP.chipValue : CAP.chipValue * 1.8,
      color: COLOR.ice,
      align: captioned ? "left" : "center",
    });
    value
      .getSceneObject()
      .getTransform()
      .setLocalPosition(captioned ? new vec3(-w / 2 + 0.8, -1.0, 0.2) : new vec3(0, 0, 0.2));
    texts.push(value);
    this.chipValue.set(key, value);
    const c = this.register(name, host, plate, texts, w);
    this.button(c, h, () => this.onChipPressed(key));
    if (key !== "SOURCES" && this.flatMaterialAsset) {
      // The same small pencil on every editable chip: the value can be changed.
      const glyph = child(host, "EditGlyph");
      glyph.getTransform().setLocalPosition(new vec3(w / 2 - 1.4, -1.2, 0.25));
      const mat = flatMaterial(this.flatMaterialAsset, withAlpha(COLOR.ice, 0.8), true);
      showMesh(glyph, pencilGlyph(), mat).setRenderOrder(ORDER.hudText);
      this.editGlyphs.set(key, { obj: glyph, mat });
    }
  }

  /** An option: its glyph and its name (the picked one is filled). */
  private makeChoice(
    row: SceneObject,
    name: string,
    label: string,
    w: number,
    glyph: OptionGlyph,
    onPress: () => void,
  ): void {
    const h = this.targetHeightCm;
    const host = child(row, name);
    const visual = child(host, "Visual");
    const plate = this.outline(
      visual,
      "Ring",
      new vec2(w, h),
      1.2,
      withAlpha(COLOR.ice, 0),
      COLOR.ice,
    );
    const t = makeText(child(visual, "Label"), wrapLabel(label, OPTION_LINE_CHARS), {
      capCm: OPTION_CAP,
      align: "left",
    });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(-w / 2 + 2.9, 0, 0.2));
    const c = this.register(name, host, plate, [t], w);
    c.glyph = child(visual, "Glyph");
    c.glyph.getTransform().setLocalPosition(new vec3(-w / 2 + 1.5, 0, 0.2));
    c.glyphKind = glyph;
    c.glyphMat = this.flatMaterialAsset
      ? flatMaterial(this.flatMaterialAsset, COLOR.ice, true)
      : null;
    this.button(c, h, onPress);
  }

  /** An action pill with a centred label. */
  /**
   * A tray button, `h` tall (the row's height by default); a primary one
   * (Measure, Done) has a light fill and a double-weight border.
   */
  private makeAction(
    row: SceneObject,
    name: string,
    label: string,
    w: number,
    onPress: () => void,
    primary: boolean = false,
    h: number = this.targetHeightCm,
  ): void {
    const host = child(row, name);
    const visual = child(host, "Visual");
    const plate = this.outline(
      visual,
      "Pill",
      new vec2(w, h),
      1.6,
      withAlpha(COLOR.ice, primary ? 0.3 : 0),
      withAlpha(COLOR.ice, primary ? 1 : 0.55),
    );
    if (primary) {
      plate.borderSize = CONTROL_BORDER * 2;
    }
    const t = makeText(child(visual, "Label"), label, { capCm: CAP.chipValue, align: "center" });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0, 0, 0.2));
    this.button(this.register(name, host, plate, [t], w), h, onPress);
  }

  // ---- behaviour ----

  private onChipPressed(key: ChipKey): void {
    if (key === "SOURCES") {
      this.onSourcesToggle.invoke();
      return;
    }
    this.open = this.open === key ? null : key;
    this.refresh();
  }

  private closeTray(): void {
    this.open = null;
    this.refresh();
  }

  private refresh(): void {
    if (!this.ready) {
      return;
    }
    const complete = this.isComplete();
    const step = this.setupStep();
    const covered = this.rowHidden || this.sourcesOpen;
    const consoleOn = !complete && !covered;
    const rowOn = complete && !covered;
    if (!rowOn) {
      this.open = null;
    }
    if (this.console) {
      this.console.enabled = consoleOn;
    }
    if (this.stepText && step !== null) {
      this.stepText.text = STEP_LINES[step];
    }
    // The current step's options during set-up (on the console's plate); afterwards a tray.
    this.arrangeOptionRows(complete);
    for (const k of ["ANCHOR", "ROPE", "DROP"] as RowKey[]) {
      const row = this.rows[k];
      const plate = this.rowPlate[k];
      if (row) {
        row.enabled = consoleOn ? step === k : rowOn && this.open === k;
      }
      if (plate) {
        plate.getSceneObject().enabled = complete;
      }
    }
    // The row: four chips, hidden while a tray replaces it (the Drop tray keeps its own chip).
    const chipsOn = rowOn && this.open === null;
    for (const name of ["AnchorChip", "RopeChip", "SourcesButton"]) {
      const c = this.controls.get(name);
      if (c) c.host.enabled = chipsOn;
    }
    const drop = this.controls.get("DropChip");
    if (drop) {
      drop.host.enabled = chipsOn || (rowOn && this.open === "DROP");
      const x = this.open === "DROP" ? this.dropChipTrayX : this.dropChipHomeX;
      drop.host.getTransform().setLocalPosition(new vec3(x, this.railY, 0));
    }
    if (this.railPlate) {
      this.railPlate.getSceneObject().enabled = chipsOn;
    }
    this.refreshReplay();
    if (this.dropHint) {
      const missed = this.dropMessage !== null;
      this.dropHint.text = missed ? this.dropMessage! : DROP_HINT;
      setTextColor(this.dropHint, missed ? COLOR.amber : COLOR.text, missed ? 1 : 0.8);
    }
    this.setChip("ANCHOR", "AnchorChip", this.anchor ? ANCHOR_NAMES[this.anchor] : "", false);
    this.setChip("ROPE", "RopeChip", this.rope ? CONNECTOR_NAMES[this.rope] : "", this.ropeRefused);
    this.setChip("DROP", "DropChip", this.dropValue, this.dropMessage !== null);
    for (const a of ANCHORS) this.setChoice(ANCHOR_HOSTS[a], this.anchor === a);
    for (const r of ROPES) this.setChoice(ROPE_HOSTS[r], this.rope === r);
    this.refreshStatus();
    this.idle = 0;
  }

  private refreshStatus(): void {
    if (!this.status || !this.statusText || !this.statusPlate) {
      return;
    }
    // The chip can stand alone (a compact warning when the card steps aside, even with the row hidden).
    const show = this.ready && this.statusLine !== null && this.open === null && !this.sourcesOpen;
    this.status.enabled = show;
    if (!show) {
      return;
    }
    this.statusText.text = this.statusLine!;
    setTextColor(this.statusText, this.statusColor);
    this.statusWidth = textWidth(this.statusLine!, 0.95) + 1.8;
    this.statusPlate.size = new vec2(this.statusWidth, STATUS_HEIGHT);
    // A bright outline in the line's own colour, no fill (the additive display cannot draw dark).
    this.statusPlate.borderColor = withAlpha(this.statusColor, 0.9);
    this.statusPlate.borderSize = CONTROL_BORDER;
    this.statusPlate
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(this.statusWidth / 2, 0, -0.3));
    this.status.getTransform().setLocalPosition(new vec3(this.statusLeft(), this.statusY(), 0));
  }

  private refreshReplay(): void {
    if (this.replayHost) {
      this.replayHost.enabled = this.replayOn && this.isRowShowing() && this.open === null;
    }
  }

  /** A chip's value and state: quiet when set, filled while its tray is open, amber on a warning. */
  private setChip(key: RowKey, name: string, value: string, warn: boolean): void {
    const c = this.controls.get(name);
    const t = this.chipValue.get(key);
    if (!c || !t) {
      return;
    }
    const open = this.open === key;
    const tint = warn ? COLOR.amber : COLOR.ice;
    t.text = wrapLabel(value, OPTION_LINE_CHARS);
    c.plate.borderColor = withAlpha(tint, warn || open ? 1 : 0.5);
    c.plate.backgroundColor = withAlpha(tint, open ? 0.3 : 0);
    setTextColor(t, warn ? COLOR.amber : COLOR.text);
    const pencil = this.editGlyphs.get(key);
    if (pencil) {
      // The pencil hides while its tray is open (the tray is the editing).
      pencil.obj.enabled = !open;
      pencil.mat.mainPass.baseColor = withAlpha(tint, 0.8);
    }
  }

  private setChoice(name: string, selected: boolean): void {
    const c = this.controls.get(name);
    if (!c) {
      return;
    }
    // Options on show are the thing to press: outlined; the picked one filled, with a full
    // bright border twice as heavy, so it cannot be mistaken for the others.
    const lit = selected || c.hovered;
    c.plate.backgroundColor = withAlpha(COLOR.ice, selected ? 0.45 : lit ? 0.26 : 0.06);
    c.plate.borderColor = withAlpha(COLOR.ice, lit ? 1 : 0.55);
    c.plate.borderSize = lit ? CONTROL_BORDER * 2 : CONTROL_BORDER;
    if (c.glyph && c.glyphMat && c.glyphKind) {
      showMesh(c.glyph, optionGlyph(c.glyphKind, selected), c.glyphMat).setRenderOrder(
        ORDER.hudText,
      );
    }
  }

  /** A choice the wearer is targeting is outlined and filled brighter, like its ring in the world. */
  private lightTargeted(): void {
    for (const a of ANCHORS) this.lightChoice(ANCHOR_HOSTS[a], this.anchor === a);
    for (const r of ROPES) this.lightChoice(ROPE_HOSTS[r], this.rope === r);
  }

  private lightChoice(name: string, selected: boolean): void {
    const c = this.controls.get(name);
    if (c && !selected && c.hovered !== this.litChoices.has(name)) {
      if (c.hovered) this.litChoices.add(name);
      else this.litChoices.delete(name);
      this.setChoice(name, false);
    }
  }

  /** True once a stood-down plane has finished fading. */
  private isGone(): boolean {
    return this.stoodDown && this.shade <= 0;
  }

  /** Draws the plane at its present opacity, with its colliders off while stood down. */
  private applyShade(): void {
    const layer = this.getLayer();
    LayerFader.setColliders(layer, !this.stoodDown);
    layer.enabled = this.shade > 0;
    if (layer.enabled) {
      this.fader.apply(layer, this.shade);
    }
  }

  private fadeStep(): void {
    const target = this.stoodDown ? 0 : 1;
    if (this.shade === target) {
      return;
    }
    const step = getDeltaTime() / FADE_SECONDS;
    this.shade =
      target > this.shade ? Math.min(1, this.shade + step) : Math.max(0, this.shade - step);
    this.applyShade();
  }

  private tick(): void {
    if (!this.ready) {
      return;
    }
    const held = this.heldHover ? this.controls.get(this.heldHover) : null;
    if (held) held.hovered = true;
    this.fadeStep();
    this.animateHints();
    this.lightTargeted();
    // Hover grows a control a little; a press shrinks it (direction section 3 states).
    let anyHover = false;
    this.controls.forEach((c) => {
      const target = c.scale < 1 ? 0.95 : c.hovered ? 1.06 : 1;
      const v = c.host.getChild(0);
      if (v) {
        const s = v.getTransform().getLocalScale().x;
        const n = s + (target - s) * Math.min(1, getDeltaTime() * 18);
        v.getTransform().setLocalScale(new vec3(n, n, 1));
      }
      anyHover = anyHover || (c.hovered && c.host.isEnabledInHierarchy);
    });
    // An open tray folds after a few seconds without hover.
    if (this.open !== null) {
      this.idle = anyHover ? 0 : this.idle + getDeltaTime();
      if (this.idle > this.autoCloseSeconds) {
        this.closeTray();
      }
    }
  }
}
